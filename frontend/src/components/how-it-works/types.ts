/** Props every How it works scene takes. */
export type SceneProps = {
  /** The scene's card is on top of the stack: play the demo. */
  active: boolean
  className?: string
  /** The demo played to the end. */
  onDone?: () => void
}
