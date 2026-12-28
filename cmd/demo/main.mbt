///|
// Print a 350 x 150 mm poster on two A4 sheets, protecting a 10 mm logo.
fn main {
  let request : @seam.Request = {
    w: 350,
    h: 150,
    pw: 210,
    ph: 297,
    margin: 10,
    overlap: 10,
    rotate: false,
    boxes: [{ x: 170, y: 40, w: 10, h: 10, weight: 7, }],
  }
  match @seam.plan(request) {
    Err(code) => println("Error: \{code}")
    Ok(layout) => {
      let x = layout.x
      let y = layout.y
      println("A4, 1:1 scale, 10 mm margins and overlap")
      println("\{x.count} columns x \{y.count} row, \{layout.pages} sheets")
      println(
        "Canvas origin inside the printable grid: (\{x.offset}, \{y.offset}) mm",
      )
      for tick in x.seams2 {
        println("Vertical seam at x = \{tick.to_double() / 2.0} mm")
      }
      println(
        "Crossing cost: centered \{layout.center_cost}, planned \{layout.cost}",
      )
    }
  }
}
