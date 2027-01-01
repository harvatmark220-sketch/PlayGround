// Keyboard + multi-touch controls with clean edge-trigger handling.
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyZ: 'jump',
  KeyJ: 'attack', KeyX: 'attack',
  KeyK: 'dash', KeyC: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash',
  KeyF: 'heal', KeyQ: 'heal',
  KeyL: 'blast', KeyR: 'blast',
  KeyV: 'shadow',
  KeyE: 'interact',
  KeyM: 'map', Tab: 'map',
  KeyI: 'inventory',
  Escape: 'pause', KeyP: 'pause',
}

export class Input {
  constructor(target = window) {
    this.held = new Set()
    this.just = new Set()
    this.framePressed = new Set()
    this.consumed = new Set()
    this.enabled = false
    this.bindKeyboard(target)
    this.virtual = new Map()
    this.keyboard = new Map()
    this.onAnyKey = null
  }

  bindKeyboard(target) {
    target.addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return
      const action = KEYMAP[e.code]
      if (!action) return
      if (this.enabled || ['pause', 'map', 'inventory', 'interact', 'jump', 'confirm'].includes(action)) e.preventDefault()
      if (!this.enabled) { this.onAnyKey?.(e, action); return }
      const keys = this.keyboard.get(action) || new Set()
      if (keys.size === 0) {
        this.held.add(action)
        this.just.add(action)
      }
      keys.add(e.code)
      this.keyboard.set(action, keys)
      if (e.repeat) e.preventDefault()
    })
    target.addEventListener('keyup', e => {
      const action = KEYMAP[e.code]
      if (!action) return
      const keys = this.keyboard.get(action)
      if (keys) {
        keys.delete(e.code)
        if (keys.size === 0) {
          this.keyboard.delete(action)
          if (!this.virtual.has(action) || this.virtual.get(action).size === 0) this.held.delete(action)
        }
      } else if (!this.virtual.has(action) || this.virtual.get(action).size === 0) {
        this.held.delete(action)
      }
    })
    target.addEventListener('blur', () => this.clear())
  }

  /** Bind DOM touch buttons carrying data-action. */
  bindTouch(root = document) {
    const buttons = root.querySelectorAll('[data-action]')
    for (const btn of buttons) {
      const action = btn.dataset.action
      const pointers = new Set()
      const down = e => {
        e.preventDefault(); e.stopPropagation()
        if (!this.enabled) return
        if (pointers.has(e.pointerId) || pointers.size > 0) return
        pointers.add(e.pointerId)
        btn.classList.add('is-down')
        this.pressVirtual(action, e.pointerId)
        if (btn.setPointerCapture) { try { btn.setPointerCapture(e.pointerId) } catch {} }
      }
      const up = e => {
        if (!pointers.has(e.pointerId)) return
        e.preventDefault()
        pointers.delete(e.pointerId)
        if (pointers.size === 0) { btn.classList.remove('is-down'); this.releaseVirtual(action, e.pointerId) }
      }
      btn.addEventListener('pointerdown', down)
      btn.addEventListener('pointerup', up)
      btn.addEventListener('pointercancel', up)
      btn.addEventListener('lostpointercapture', up)
      btn.addEventListener('contextmenu', e => e.preventDefault())
    }
  }

  pressVirtual(action, pointerId) {
    let set = this.virtual.get(action)
    if (!set) { set = new Set(); this.virtual.set(action, set) }
    if (set.size === 0) { this.held.add(action); this.just.add(action) }
    set.add(pointerId)
  }

  releaseVirtual(action, pointerId) {
    const set = this.virtual.get(action)
    if (!set) return
    set.delete(pointerId)
    if (set.size === 0) {
      this.virtual.delete(action)
      if (!this.keyboard.has(action) || this.keyboard.get(action).size === 0) this.held.delete(action)
    }
  }

  beginFrame() {
    this.framePressed = new Set(this.just)
    this.just.clear()
    this.consumed.clear()
  }

  endFrame() { this.framePressed.clear(); this.consumed.clear() }

  pressed(action) {
    if (!this.framePressed.has(action) || this.consumed.has(action)) return false
    this.consumed.add(action)
    return true
  }

  down(action) { return this.held.has(action) }

  /** Snapshot for the player controller. */
  snapshot() {
    return {
      left: this.down('left'), right: this.down('right'), up: this.down('up'), down: this.down('down'),
      jump: this.down('jump'), jumpPressed: this.pressed('jump'),
      attackPressed: this.pressed('attack'), attackHeld: this.down('attack'),
      dashPressed: this.pressed('dash'),
      blastPressed: this.pressed('blast'),
      shadowPressed: this.pressed('shadow'),
      heal: this.down('heal'), healPressed: this.pressed('heal'),
      interactPressed: this.pressed('interact'),
    }
  }

  clear() { this.held.clear(); this.just.clear(); this.framePressed.clear(); this.consumed.clear(); this.virtual.clear(); this.keyboard.clear() }
}
