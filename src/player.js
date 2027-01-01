// Wren's body, physics and combat — tuned for responsive keyboard and touch play.
import { clamp, approach } from './utils.js'

export const PW = 30, PH = 54
export const RUN_SPEED = 335
export const JUMP_V = -870
export const DJUMP_V = -800
export const GRAVITY = 2400
export const DASH_SPEED = 880
export const DASH_TIME = 0.19
export const DASH_CD = 0.52
export const HEAL_TIME = 0.78
export const SOUL_COST = 33
export const ATTACK_DUR = [0.3, 0.3, 0.38]
export const NAIL_DAMAGE = 2

export class Player {
  constructor() { this.reset(120, 640, 1) }

  reset(x, feet, facing = 1) {
    this.w = PW; this.h = PH
    this.x = x; this.y = feet - PH; this.vx = 0; this.vy = 0; this.facing = facing
    this.onGround = false; this.coyote = 0; this.jumpBuffer = 0; this.jumpHeldPrev = false; this.jumpCut = false
    this.jumpsLeft = 0; this.dashT = 0; this.dashCD = 0; this.dashDir = 1; this.airDashUsed = false
    this.attackT = 0; this.attackDur = 0.3; this.attackCombo = 0; this.comboWindow = 0; this.attackDown = false
    this.attackId = 0; this.pogoUsed = false; this.attackBuffer = 0
    this.healTimer = 0; this.healing = false; this.restT = 0; this.restDone = false
    this.hurtT = 0; this.invuln = 0; this.hitFlash = 0; this.deadT = 0
    this.state = 'idle'; this.animT = 0; this.runPhase = 0; this.stateT = 0
    this.standingOn = null; this.lastSafe = { x, y: feet - PH }
    this.moveAxis = 0; this.downHeld = false
    this.afterimageT = 0; this.dustT = 0
    this.landSquash = 0; this.landT = 0
    // new abilities
    this.onWall = 0; this.wallDir = 0; this.wallJumpLock = 0
    this.slamT = 0; this.slamImpact = 0
    this.shadowT = 0; this.shadowCD = 0
    this.blastCD = 0
  }

  get rect() { return { x: this.x, y: this.y, w: this.w, h: this.h } }
  get cx() { return this.x + this.w / 2 }
  get cy() { return this.y + this.h / 2 }
  get feet() { return this.y + this.h }

  placeAt(x, feet, facing = 1) {
    this.reset(x, feet, facing)
    this.invuln = 0.4
  }

  bufferJump() { this.jumpBuffer = 0.14 }

  /** Called when a hit lands, so air control resets fairly. */
  onEnemyHit() {
    if (this.attackDown && !this.pogoUsed) {
      this.pogoUsed = true
      this.vy = -690
      this.onGround = false
      this.jumpsLeft = 1
      this.dashCD = Math.min(this.dashCD, 0.1)
    }
  }

  update(dt, input, game) {
    const S = game.state
    const A = S.abilities
    this.animT += dt; this.stateT += dt
    if (this.hurtT > 0) this.hurtT -= dt
    if (this.invuln > 0) this.invuln -= dt
    if (this.hitFlash > 0) this.hitFlash -= dt
    if (this.dashCD > 0) this.dashCD -= dt
    if (this.comboWindow > 0) this.comboWindow -= dt
    if (this.jumpBuffer > 0) this.jumpBuffer -= dt
    if (this.attackBuffer > 0) this.attackBuffer -= dt
    if (this.landSquash > 0) this.landSquash = Math.max(0, this.landSquash - dt * 5.5)
    if (this.landT > 0) this.landT -= dt
    this.downHeld = input.down

    // ── Death: let the animation play out; game handles respawn ──────────────
    if (this.state === 'dead') {
      this.deadT += dt
      this.vx = 0; this.vy = Math.min(this.vy + GRAVITY * dt, 700)
      this.moveAndCollide(dt, game, true)
      return
    }

    // ── Resting at a bench ───────────────────────────────────────────────────
    if (this.restT > 0) {
      this.restT -= dt
      this.vx = 0; this.vy = 0
      this.state = 'rest'
      this.applyGravityOnly(dt)
      if (this.restT <= 0) { this.state = 'idle'; game.onRestFinished?.() }
      return
    }

    // ── Hurt knockback: no control for a beat ────────────────────────────────
    if (this.hurtT > 0) {
      this.state = 'hurt'
      this.healTimer = 0; this.attackT = 0; this.dashT = 0
      this.vx = approach(this.vx, 0, 900 * dt)
      this.vy = Math.min(this.vy + GRAVITY * dt, 1100)
      this.moveAndCollide(dt, game, true)
      if (this.hurtT <= 0 && this.onGround) { this.hurtT = 0 }
      return
    }

    const axis = (input.right ? 1 : 0) - (input.left ? 1 : 0)
    this.moveAxis = axis
    const bonus = game.relicBonuses ? game.relicBonuses() : { speed:1, heal:1, dash:1 }

    // ── Focus / healing ──────────────────────────────────────────────────────
    const canHeal = input.heal && S.hp < S.hpMax && S.soul >= SOUL_COST && this.dashT <= 0 && this.attackT <= 0 && this.onGround
    if (this.healing) {
      if (!input.heal || this.hurtT > 0 || !this.onGround || S.soul < SOUL_COST) { this.healing = false; this.healTimer = 0 }
      else {
        this.healTimer += dt
        // focus particles rising around Wren
        if (Math.random() < dt * 34) game.spawnFocusParticle(this.cx + (Math.random() - 0.5) * 50, this.feet - Math.random() * 30)
        if (this.healTimer >= HEAL_TIME * (bonus.heal || 1)) {
          this.healing = false; this.healTimer = 0
          S.soul -= SOUL_COST
          if (S.hp < S.hpMax) S.hp += 1
          game.onHeal()
        }
      }
    } else if (canHeal && !this.healing && input.healPressed) {
      this.healing = true; this.healTimer = 0
      game.sfx('focusStart')
    }
    if (this.healing) {
      this.state = 'heal'
      this.vx = approach(this.vx, 0, 3000 * dt)
      this.vy = Math.min(this.vy + GRAVITY * dt, 1100)
      this.moveAndCollide(dt, game)
      return
    }

    // ── Dash ─────────────────────────────────────────────────────────────────
    if (input.dashPressed && A.dash && this.dashCD <= 0 && !this.healing) {
      const dir = axis !== 0 ? axis : this.facing
      if (this.onGround || !this.airDashUsed) {
        this.facing = dir; this.dashDir = dir; this.dashT = DASH_TIME * (bonus.dash || 1)
        this.dashCD = DASH_CD / (bonus.dash || 1)
        this.attackT = 0; this.healTimer = 0
        if (!this.onGround) this.airDashUsed = true
        this.invuln = Math.max(this.invuln, 0.09)
        this.afterimageT = 0
        game.onDashStart()
      }
    }
    if (this.dashT > 0) {
      this.dashT -= dt
      const k = clamp(this.dashT / (DASH_TIME * (bonus.dash || 1)), 0, 1)
      this.vx = this.dashDir * DASH_SPEED * (0.75 + 0.25 * k) * (1 + ((bonus.dash || 1) - 1) * 0.35)
      this.vy = 0
      this.afterimageT -= dt
      if (this.afterimageT <= 0) { game.addAfterimage(); this.afterimageT = 0.028 }
      const hitWall = this.moveAndCollide(dt, game, false, true)
      if (hitWall) { this.dashT = 0; this.vx = 0 }
      if (this.dashT <= 0) { this.vx = this.dashDir * RUN_SPEED * 0.72 }
      this.state = 'dash'
      return
    }

    // ── Horizontal movement ──────────────────────────────────────────────────
    const attacking = this.attackT > 0
    const speedMul = (attacking && this.onGround ? 0.52 : 1) * (bonus.speed || 1)
    if (this.wallJumpLock > 0) this.wallJumpLock -= dt
    if (this.shadowCD > 0) this.shadowCD -= dt
    if (this.blastCD > 0) this.blastCD -= dt
    if (this.shadowT > 0) {
      this.shadowT -= dt
      if (this.shadowT <= 0) { this.shadowT = 0; this.invuln = Math.min(this.invuln, 0.15) }
      else { this.invuln = Math.max(this.invuln, 0.06) }
    }
    if (axis !== 0 && !attacking && this.wallJumpLock <= 0) this.facing = axis
    if (axis !== 0) {
      const accel = this.onGround ? 3900 : (this.wallJumpLock > 0 ? 1200 : 2600)
      const maxSp = RUN_SPEED * speedMul * (this.shadowT > 0 ? 1.18 : 1)
      this.vx = approach(this.vx, axis * maxSp, accel * dt)
    } else {
      this.vx = approach(this.vx, 0, (this.onGround ? 4200 : 900) * dt)
    }

    // ── Jumping (with coyote time, buffering and double jump) ────────────────
    if (this.onGround) { this.coyote = 0.115; this.jumpsLeft = A.doubleJump ? 1 : 0; this.airDashUsed = false }
    else if (this.coyote > 0) this.coyote -= dt

    if (input.jumpPressed) this.jumpBuffer = 0.14
    // Ground slam: Down + Jump in air
    if (A.slam && input.jumpPressed && input.down && !this.onGround && this.coyote <= 0 && this.dashT <= 0) {
      this.slamT = 0.45; this.vy = 980; this.vx *= 0.25; this.jumpBuffer = 0; this.attackT = 0; this.healing = false
      game.onSlamStart && game.onSlamStart()
    }
    if (this.jumpBuffer > 0 && this.slamT <= 0) {
      if (this.onGround || this.coyote > 0) {
        this.vy = JUMP_V * (bonus.jump || 1); this.onGround = false; this.coyote = 0; this.jumpBuffer = 0; this.jumpCut = false
        game.onJump(false)
      } else if (A.wallJump && this.onWall !== 0) {
        // wall jump
        this.vy = JUMP_V * 0.96 * (bonus.jump || 1); this.vx = -this.onWall * 360; this.facing = -this.onWall
        this.wallJumpLock = 0.12; this.jumpBuffer = 0; this.jumpCut = false; this.onWall = 0
        game.onJump(false); game.onWallJump && game.onWallJump()
      } else if (this.jumpsLeft > 0 && A.doubleJump) {
        this.jumpsLeft--; this.vy = DJUMP_V * (bonus.jump || 1); this.jumpBuffer = 0; this.jumpCut = false
        game.onJump(true)
      }
    }
    // variable jump height: releasing jump early trims upward velocity once
    if (!input.jump && this.jumpHeldPrev && !this.jumpCut && this.vy < -260 && this.slamT <= 0) { this.vy *= 0.54; this.jumpCut = true }
    this.jumpHeldPrev = input.jump
    const lowGrav = input.jump && this.vy < 0 ? 0.84 : 1

    // ── Spirit Blast ─────────────────────────────────────────────────────────
    if (input.blastPressed && A.blast && this.blastCD <= 0 && S.soul >= 20 && !this.healing && this.slamT <= 0) {
      S.soul = Math.max(0, S.soul - 20)
      this.blastCD = 0.55
      const dir = this.facing || 1
      game.spawnSpiritBlast(this.cx + dir * 24, this.cy - 10, dir)
      game.sfx && game.sfx('blast')
    }
    // ── Shadow Veil ──────────────────────────────────────────────────────────
    if (input.shadowPressed && A.shadow && this.shadowCD <= 0 && S.soul >= 25 && !this.healing) {
      S.soul = Math.max(0, S.soul - 25)
      this.shadowT = 1.2
      this.shadowCD = 2.8
      this.invuln = Math.max(this.invuln, 1.2)
      game.sfx && game.sfx('shadow')
      game.burst && game.burst(this.cx, this.cy, { count: 14, kind:'dot', colors:['#b89cff','#6e58a8','#ffffff'], speed:180, size:3, life:0.5 })
    }

    // ── Attack (three-hit nail combo; early presses chain smoothly) ─────────────
    if (input.attackPressed) this.attackBuffer = 0.15
    const earlyChain = this.attackT > 0 && this.attackT < this.attackDur * 0.34 && this.attackCombo < 2 && !this.attackDown
    if (this.attackBuffer > 0 && (this.attackT <= 0 || earlyChain) && this.slamT <= 0) {
      if (this.attackT > 0) this.attackCombo = Math.min(2, this.attackCombo + 1)
      else if (this.attackDown) this.attackCombo = 0
      else this.attackCombo = this.comboWindow > 0 ? (this.attackCombo + 1) % 3 : 0
      this.attackDown = input.down && !this.onGround
      this.attackDur = this.attackDown ? 0.32 : ATTACK_DUR[this.attackCombo]
      this.attackT = this.attackDur
      this.attackId++; this.pogoUsed = false; this.attackBuffer = 0; this.comboWindow = 0
      if (axis !== 0) this.facing = axis
      game.onAttackStart(this)
    }
    if (this.attackT > 0) {
      this.attackT -= dt
      if (this.attackT <= 0) { this.comboWindow = 0.22; this.attackT = 0; this.attackDown = false }
    }

    // ── Gravity & integration ────────────────────────────────────────────────
    if (this.slamT > 0) {
      this.slamT -= dt
      this.vy = Math.max(this.vy, 980)
      this.vx *= Math.pow(0.001, dt)
    } else {
      const gravMul = (A.wallJump && this.onWall !== 0 && !this.onGround && this.vy > 0 && ((this.onWall<0&&input.left)||(this.onWall>0&&input.right))) ? 0.18 : lowGrav
      this.vy = Math.min(this.vy + GRAVITY * gravMul * dt, (A.wallJump && this.onWall !== 0 && ((this.onWall<0&&input.left)||(this.onWall>0&&input.right))) ? 220 : 1180)
    }
    const wasSlamming = this.slamT > 0 || this.vy > 900
    const hitWall = this.moveAndCollide(dt, game)
    // wall contact detection
    this.onWall = 0
    if (hitWall && !this.onGround && A.wallJump) {
      // probe sides
      if (input.left || axis < 0) this.onWall = -1
      if (input.right || axis > 0) this.onWall = 1
      if (this.onWall === 0) this.onWall = this.facing
    }
    if (hitWall && this.vx === 0) { /* slide down walls naturally */ }
    // slam impact
    if (wasSlamming && this.onGround && this.slamImpact <= 0 && (this.slamT > -1)) {
      // if we were in slam mode (tracked by high downward speed / slamT window)
    }
    if (this.slamT > 0 && this.onGround) {
      this.slamT = 0; this.slamImpact = 0.25
      game.onSlamLand && game.onSlamLand(this.cx, this.feet)
    }
    if (this.slamImpact > 0) this.slamImpact -= dt

    // footstep dust while running
    if (this.onGround && Math.abs(this.vx) > 180) {
      this.dustT -= dt
      if (this.dustT <= 0) { game.spawnRunDust(this.cx - this.facing * 10, this.feet); this.dustT = 0.17 }
    }

    // ── Animation state ──────────────────────────────────────────────────────
    if (this.attackT > 0) this.state = 'attack'
    else if (this.slamT > 0) this.state = 'slam'
    else if (!this.onGround) {
      if (A.wallJump && this.onWall !== 0 && ((this.onWall<0&&input.left)||(this.onWall>0&&input.right)) && this.vy > 0) this.state = 'wallslide'
      else this.state = this.vy < -40 ? 'jump' : 'fall'
    }
    else if (Math.abs(this.vx) > 26) this.state = 'run'
    else this.state = 'idle'
    if (this.state === 'run') this.runPhase += dt * (9.5 + Math.abs(this.vx) / RUN_SPEED * 7.5)
  }

  applyGravityOnly(dt) {
    if (this.vy < 0) this.vy += GRAVITY * dt
  }

  /** Resolve player against all solids. Returns true if a horizontal wall was hit. */
  moveAndCollide(dt, game, noExit = false, dashing = false) {
    const solids = game.solids
    // carry with moving platform
    if (this.standingOn && this.standingOn.ref && this.standingOn.ref.isMover) {
      const m = this.standingOn.ref
      this.x += m.dx; this.y += m.dy
    }
    let hitWall = false
    // X axis
    this.x += this.vx * dt
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i]
      if (this.x < s.x + s.w && this.x + this.w > s.x && this.y < s.y + s.h && this.y + this.h > s.y) {
        if (this.vx > 0) { this.x = s.x - this.w; hitWall = true; this.vx = 0 }
        else if (this.vx < 0) { this.x = s.x + s.w; hitWall = true; this.vx = 0 }
        else { // embedded (e.g. platform moved into us)
          const cx = this.x + this.w / 2
          if (cx < s.x + s.w / 2) this.x = s.x - this.w; else this.x = s.x + s.w
        }
      }
    }
    // Y axis
    const prevGround = this.onGround
    this.onGround = false
    this.standingOn = null
    this.y += this.vy * dt
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i]
      if (this.x < s.x + s.w && this.x + this.w > s.x && this.y < s.y + s.h && this.y + this.h > s.y) {
        if (this.vy >= 0) {
          this.y = s.y - this.h
          this.onGround = true
          this.standingOn = s
          if (this.vy > 220 && !prevGround) { this.landSquash = clamp(this.vy / 1400, 0.12, 1); this.landT = 0.12 }
          if (this.vy > 520 && !prevGround) game.onLand(this.vy)
          this.vy = 0
        } else if (this.vy < 0) {
          this.y = s.y + s.h
          this.vy = 0
        }
      }
    }
    // Keep track of a safe place to return to after touching hazards
    if (this.onGround && (!this.standingOn || !this.standingOn.ref || (!this.standingOn.ref.isMover && !this.standingOn.ref.isArena))) {
      if (!game.isHazardNear(this.cx, this.feet)) this.lastSafe = { x: this.x, y: this.y }
    }
    return hitWall
  }

  /** Nail hitbox for the active part of a swing, or null. */
  attackHitbox() {
    if (this.attackT <= 0) return null
    const u = 1 - this.attackT / this.attackDur
    if (u < 0.1 || u > 0.66) return null
    if (this.attackDown) return { x: this.x - 26, y: this.y + this.h - 12, w: this.w + 52, h: 66, down: true }
    const reach = this.attackCombo === 2 ? 116 : 96
    return { x: this.facing > 0 ? this.x + this.w - 8 : this.x - reach + 8, y: this.y - 28, w: reach, h: 102, down: false }
  }

  hurt(amount, fromX, game) {
    if (this.state === 'dead' || this.invuln > 0 || this.restT > 0) return false
    const S = game.state
    const guard = (game.relicBonuses ? game.relicBonuses().guard : 1) || 1
    let dmg = amount
    if (guard > 1) dmg = Math.max(0, Math.round(amount * (2 - guard)))
    S.hp = Math.max(0, S.hp - dmg)
    this.invuln = 1.15
    this.hitFlash = 0.24
    this.vx = (this.cx < fromX ? -1 : 1) * 300
    this.vy = -320
    this.onGround = false
    this.attackT = 0; this.healing = false; this.healTimer = 0; this.dashT = 0; this.comboWindow = 0
    if (S.hp <= 0) {
      this.die(game)
    } else {
      this.hurtT = 0.32; this.state = 'hurt'
      game.onPlayerHurt(fromX)
    }
    return true
  }

  hazardHit(type, game) {
    if (this.state === 'dead') return
    const S = game.state
    if (this.invuln <= 0) {
      const guard = (game.relicBonuses ? game.relicBonuses().guard : 1) || 1
      let dmg = 1
      if (guard > 1) dmg = Math.max(0, Math.round(1 * (2 - guard)))
      S.hp = Math.max(0, S.hp - dmg)
      this.hitFlash = 0.25
    }
    if (S.hp <= 0) { this.die(game); return }
    game.onHazardHit(type)
    this.x = this.lastSafe.x; this.y = this.lastSafe.y
    this.vx = 0; this.vy = 0; this.dashT = 0; this.attackT = 0; this.healing = false; this.healTimer = 0; this.hurtT = 0
    this.invuln = Math.max(this.invuln, 1.1)
    this.onGround = false
  }

  die(game) {
    this.state = 'dead'; this.deadT = 0; this.hp = 0
    this.vx = 0; this.vy = -180; this.dashT = 0; this.attackT = 0; this.healing = false; this.hurtT = 0
    game.onPlayerDeath()
  }
}
