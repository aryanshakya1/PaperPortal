# PaperPortal — Physics Models & Scientific Validation

All simulation math lives in pure, framework-agnostic TypeScript modules under `src/lib/physics/`. Internal calculations operate strictly in **SI units** at full IEEE-754 floating-point precision; rounding occurs only at the presentation layer.

---

## 1. Projectile Motion (`src/lib/physics/`)

**Assumptions:** Uniform downward gravity ($a_y = -g$), flat horizontal ground at $y = 0$, point mass, zero air drag or wind, simulation ends at first ground contact.

**Equations:**

$$v_{x0} = v_0 \cos\theta, \qquad v_{y0} = v_0 \sin\theta$$

$$x(t) = v_{x0}\, t, \qquad y(t) = h_0 + v_{y0}\, t - \frac{1}{2} g t^2$$

$$T = \frac{v_{y0} + \sqrt{v_{y0}^2 + 2gh_0}}{g}, \qquad R = v_{x0}\, T, \qquad H_{\max} = h_0 + \frac{v_{y0}^2}{2g}$$

$$K = \frac{1}{2}m(v_x^2 + v_y^2), \qquad U = mgy, \qquad E = K + U = E_0$$

*The simplified equal-height formula $R = v_0^2\sin(2\theta)/g$ holds only when $h_0 = 0$; the engine always solves the general quadratic root for $T$.*

**Gravity Presets:** Earth `9.81 m/s²`, Moon `1.62 m/s²`, Mars `3.71 m/s²`, Jupiter `24.79 m/s²`, plus custom `[0.1, 100] m/s²`.

**Bounds:** $v_0 \in [0, 200]\text{ m/s}$, $\theta \in [0, 90]^\circ$, $h_0 \in [0, 1000]\text{ m}$, $g \in [0.1, 100]\text{ m/s}^2$, $m \in [0.01, 1000]\text{ kg}$.

---

## 2. Simple Pendulum (`src/lib/physics/pendulum/`)

**Assumptions:** Rigid massless inextensible string, point-mass bob, uniform gravity, zero damping or air resistance.

**Nonlinear Equation of Motion:**

$$\frac{d^2\theta}{dt^2} = -\frac{g}{L}\sin\theta$$

**Method:** Fixed-step **4th-order Runge-Kutta (RK4)** integration with cubic Hermite interpolation for smooth frame-independent sampling. Exact nonlinear period is computed via the complete elliptic integral of the first kind $K(k)$ evaluated by the **Arithmetic-Geometric Mean (AGM)** algorithm:

$$T_{\text{nonlin}} = 4\sqrt{\frac{L}{g}}\, K\!\left(\sin\frac{|\theta_0|}{2}\right), \qquad T_{\text{small}} = 2\pi\sqrt{\frac{L}{g}}$$

**Energy & Tension:**

$$K = \frac{1}{2} m L^2 \omega^2, \qquad U = m g L (1 - \cos\theta), \qquad T_{\text{string}} = m(g\cos\theta + L\omega^2)$$

*Detailed documentation: [PENDULUM.md](PENDULUM.md).*

---

## 3. Spring-Mass Oscillator (`src/lib/physics/spring/`)

**Assumptions:** Horizontal 1D linear Hookean spring ($F_s = -kx$), viscous damping proportional to velocity ($F_d = -cv$), massless spring, no dry friction.

**Equation of Motion & Characteristics:**

$$m x'' + c x' + k x = 0$$

$$\omega_0 = \sqrt{\frac{k}{m}}, \qquad T_0 = 2\pi\sqrt{\frac{m}{k}}, \qquad c_c = 2\sqrt{mk}, \qquad \zeta = \frac{c}{c_c}$$

**Method:** Exact **closed-form analytical solutions** for all four regimes (with stable near-critical continuity):

- **Undamped ($\zeta = 0$):** Pure simple harmonic motion; constant mechanical energy $E_0 = \frac{1}{2}mv_0^2 + \frac{1}{2}kx_0^2$.
- **Underdamped ($0 < \zeta < 1$):** Decaying oscillation at $\omega_d = \omega_0\sqrt{1 - \zeta^2}$; inward phase-space spiral.
- **Critically damped ($\zeta = 1$):** Fastest non-oscillatory decay parameter; *damped period is undefined*. (Nonzero initial velocity can still produce a single equilibrium crossing.)
- **Overdamped ($\zeta > 1$):** Sum of two real exponentially decaying modes; *damped period is undefined*.

**Energy Accounting:**

$$E_{\text{mech}}(t) = \frac{1}{2}mv^2 + \frac{1}{2}kx^2, \qquad E_{\text{diss}}(t) = E_0 - E_{\text{mech}}(t), \qquad P_{\text{diss}} = -\frac{dE}{dt} = cv^2$$

*Detailed documentation: [SPRING.md](SPRING.md).*

---

## 4. Reference Benchmarks (Verified in Automated Tests & Production UI)

| Laboratory | Configuration | Quantity | Expected Value |
| --- | --- | --- | --- |
| Projectile Motion | $v_0=20\text{ m/s},\ \theta=45^\circ,\ h_0=0,\ m=1\text{ kg},\ g=9.81\text{ m/s}^2$ | Range / Max height / Flight time / $E_0$ | `40.77 m` / `10.19 m` / `2.88 s` / `200.00 J` |
| Simple Pendulum | $L=1\text{ m},\ \theta_0=30^\circ,\ m=1\text{ kg},\ g=9.81\text{ m/s}^2$ | $T_{\text{nonlin}}$ / $T_{\text{small}}$ / Error | `2.041 s` / `2.006 s` / `1.71%` |
| Spring-Mass (SHM) | $m=1\text{ kg},\ k=20\text{ N/m},\ x_0=0.2\text{ m},\ v_0=0,\ c=0$ | $\omega_0$ / $T_0$ / $E_0$ / $c_c$ | `4.472 rad/s` / `1.405 s` / `0.400 J` / `8.944 N·s/m` |
| Spring Force Cancel | $m=1\text{ kg},\ k=20\text{ N/m},\ x_0=0.10\text{ m},\ v_0=-1\text{ m/s},\ c=2$ | $F_s$ / $F_d$ / $F_{\text{net}}$ / $P_{\text{diss}}$ | `-2 N` / `+2 N` / `0 N` / `2 W` |

Run all scientific invariants and edge-case tests with `npm run test` (`169/169` passing across `25` files at Phase 10.1).
