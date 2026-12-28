///|
test "budget adapter keeps the original response schema and defaults" {
  let raw =
    #|{"w":480,"h":330,"pw":210,"ph":297,"margin":10,"overlap":10,"rotate":true,"boxes":[[215,43,50,50,8],[36,153,126,24,5]]}
  assert_eq(@preview.plan_with_budget(raw, 0, 0), @preview.plan(raw))
  assert_eq(
    @preview.plan_with_budget(raw, 8, 0),
    @preview.plan_with_clearance(raw, 8),
  )
  let actual = @preview.plan_with_budget(raw, 8, 2)
  let expected =
    #|{"ok":true,"rotated":false,"pw":210,"ph":297,"usableW":190,"usableH":277,"cols":3,"rows":2,"pages":6,"offsetX":15,"offsetY":87,"slackX":70,"slackY":214,"seamsX":[170,350],"seamsY":[185],"cost":0,"centerCost":10,"centerDistance2":80}
  assert_eq(actual, expected)
  assert_eq(
    @preview.plan_with_budget(raw, 8, 21),
    "{\"ok\":false,\"error\":\"BUDGET\"}",
  )
}
