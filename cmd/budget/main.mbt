///|
// A synthetic 480 x 330 mm poster. The first rectangle protects the sun,
// the second protects the title. This is the viewer's built-in design.
fn main {
  let input : @seam.Request = {
    w: 480,
    h: 330,
    pw: 210,
    ph: 297,
    margin: 10,
    overlap: 10,
    rotate: true,
    boxes: [
      { x: 215, y: 43, w: 50, h: 50, weight: 8, },
      { x: 36, y: 153, w: 126, h: 24, weight: 5, },
    ],
  }
  for budget in [0, 1, 2] {
    match @seam.plan_with_budget(input, 8, budget) {
      Err(code) => println("Error: \{code}")
      Ok(layout) => {
        let x = layout.x
        let y = layout.y
        println("Extra sheets allowed: \{budget}")
        println(
          "\{layout.pages} sheets, \{layout.pw} x \{layout.ph} mm, crossing cost \{layout.cost}",
        )
        println("Offsets: (\{x.offset}, \{y.offset}) mm")
        for tick in x.seams2 {
          println("Vertical join at x = \{tick.to_double() / 2.0} mm")
        }
        for tick in y.seams2 {
          println("Horizontal join at y = \{tick.to_double() / 2.0} mm")
        }
      }
    }
  }
}
