// Fixed-time signal at the mid-block crosswalk.
// Yellow = 1 s reaction + v/(2a) at 13.9 m/s and 3 m/s^2 => 3.3 s, rounded to 3.5 s.
// Pedestrian clearance = 14 m crossing / 1.07 m/s (3.5 ft/s design speed) => 13 s.
export class SignalCycle {
  constructor() {
    this.phases = [
      { car: 'G', ped: 'DONT', d: 30 },
      { car: 'Y', ped: 'DONT', d: 3.5 },
      { car: 'R', ped: 'DONT', d: 2 },
      { car: 'R', ped: 'WALK', d: 8 },
      { car: 'R', ped: 'FLASH', d: 13 },
      { car: 'R', ped: 'DONT', d: 2 },
    ];
    this.T = this.phases.reduce((s, p) => s + p.d, 0);
    this.t = 6;
    this.update(0);
  }
  update(dt) {
    this.t = (this.t + dt) % this.T;
    let acc = 0;
    for (let i = 0; i < this.phases.length; i++) {
      const p = this.phases[i];
      if (this.t < acc + p.d) {
        this.idx = i; this.car = p.car; this.ped = p.ped; this.remain = acc + p.d - this.t;
        // seconds left for crossing (WALK + FLASH)
        if (p.ped === 'WALK') this.pedLeft = this.remain + this.phases[4].d;
        else if (p.ped === 'FLASH') this.pedLeft = this.remain;
        else this.pedLeft = 0;
        break;
      }
      acc += p.d;
    }
  }
}
