#!/usr/bin/env python3
"""Independent, lossless static checks. Units: mm, degrees, N m, N. Python 3."""
import argparse
from fractions import Fraction as Q
import json
from math import cos, isfinite, radians, tan


def need(ok, msg):
    if not ok:
        raise ValueError(msg)


def solve(rows, rhs):
    """Solve A x=b exactly. Raises on inconsistent or non-unique solutions."""
    need(len(rows) == len(rhs) > 0, "행 수 오류")
    n = len(rows[0])
    need(n and all(len(r) == n for r in rows), "열 수 오류")
    m = [[Q(str(v)) for v in row] + [Q(str(b))] for row, b in zip(rows, rhs)]
    pivots = []
    for col in range(n):
        k = len(pivots)
        p = next((j for j in range(k, len(m)) if m[j][col]), None)
        if p is None:
            continue
        m[p], m[k] = m[k], m[p]
        m[k] = [v / m[k][col] for v in m[k]]
        for j, row in enumerate(m):
            if j != k and row[col]:
                m[j] = [a - row[col]*b for a, b in zip(row, m[k])]
        pivots.append(col)
    need(all(any(r[:-1]) or not r[-1] for r in m), "구속 충돌")
    need(len(pivots) == n, "자유도 잔존")
    return [r[-1] for r in m[:n]]


def mesh(mn, z, beta, alpha, hand, torque, paths):
    need(mn > 0 and z > 0 and paths > 0 and 0 <= beta < 90 and
         0 < alpha < 90 and hand in ('RH','LH'), "모듈·잇수·경로 수·각도·손 확인")
    b = radians(beta)
    d = mn*z/cos(b)
    ft = 2000*torque/d/paths
    return dict(d_mm=d, Ft_N_each=ft, Fr_abs_N_each=abs(ft)*tan(radians(alpha))/cos(b),
                Fa_N_each=(-1 if hand == 'RH' else 1)*ft*tan(b),
                convention="MUSE, reference circle, equal sharing")


def simple(sun, ring, planets):
    need(ring > sun > 0 and planets > 0, "링 > 선 > 0, 피니언 개수 > 0 필요")
    return dict(planet_teeth=(ring-sun)/2, integer_planet=(ring-sun)%2 == 0,
                equal_spacing_phase=(sun+ring)%planets == 0,
                ring_fixed_i=1+ring/sun, sun_fixed_i=1+sun/ring,
                carrier_fixed_i=-ring/sun, scope="standard simple, clearance unchecked")


def cst(teeth, torque):
    s, r, u, v = teeth
    need(r > s > 0 and v > u > 0, "각 세트 링 > 선 > 0 필요")
    # [S1, X, O, S2]. Unit input speed. Ideal brake reaction on housing.
    rows = [[s, r, -s-r, 0], [0, -u-v, v, u]]
    c1, c2, b2 = [1,0,0,0], [0,1,0,0], [0,0,0,1]
    ratios = []
    speeds = []
    for a, b, speed in [(c1,c2,0), (c1,b2,0), (c1,c2,1), (c2,b2,0)]:
        w = solve(rows+[a,b], [0,0,1,speed])
        ratios.append(1/w[2])
        speeds.append(list(map(float,w)))
    need(ratios[1] == 1+(ratios[0]-1)*(1-ratios[3]), "단비 종속식 불일치")
    return dict(i=list(map(float,ratios)), speed_S1_X_O_S2=speeds,
                rpm_retained_D12=float(ratios[1]/ratios[0]),
                B1_D1_abs_Nm=abs(torque)*r/s,
                B2_D2_abs_Nm=abs(torque)*float(ratios[1]-1),
                B2_D4_abs_Nm=abs(torque)*float(1-ratios[3]),
                phase_and_clearance="unchecked")


def a7(gear, torque, rev_coef):
    """Fixed V4.1 sheet geometry and hands. T4 is a signed sheet value."""
    need(rev_coef >= 0, "후진 보정계수는 0 이상")
    g = 1 if gear == 'R' else int(gear)
    need(1 <= g <= 7, "D1~D7 또는 R 필요")
    # I, C1=S2, C2=S3, R2, S4, C34, O. S1 grounded.
    rows = [[82,-132,0,0,0,0,0], [0,34,48,-82,0,0,0],
            [0,0,50,0,0,-144,94], [0,0,0,0,34,60,-94]]
    links = [[0,1,0,0,-1,0,0], [0,0,1,-1,0,0,0], [1,0,0,0,0,-1,0],
             [0,0,0,1,0,0,0], [0,0,1,0,0,0,0]]
    pair = [(0,3),(0,4),(0,1),(0,2),(1,2),(2,4),(2,3)][g-1]
    rows.extend(links[k] for k in pair)
    w = solve(rows+[[1,0,0,0,0,0,0]], [0]*6+[1])
    i = 1/w[-1]
    lam = solve(list(zip(*rows)), [1,0,0,0,0,0,-i])
    eff = torque*(-rev_coef if gear == 'R' else 1)
    spec = [(50,22.5,70.4478),(34,20.9307,54.4),(50,20,82.05479),(34,20,57.5571)]
    a,b,c,d = [2000*eff*float(l*z)*tan(radians(angle))/diam
               for l,(z,angle,diam) in zip(lam,spec)]
    t4 = [d-c-b, d-c, b+d-c, d, 0, -c, b-c][g-1]
    return dict(i_kinematic=float(i), T_eff_Nm=eff, F1_to_F5_N=[a,b,c,d,d-c], T4_N=t4,
                scope="MUSE V4.1 reference, R uses reversed input")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    sub = cli.add_subparsers(dest="mode", required=True)
    for key, fields, desc in [
        ("mesh", "mn z beta alpha hand torque paths", "평행축 치합력, 기준원"),
        ("simple", "sun ring planets", "단순 유성 표준 잇수와 위상"),
        ("cst", "teeth torque", "4단 교차 연결, 잇수 S1 R1 S2 R2"),
        ("a7", "gear torque rev_coef", "7단 시트 재현, 배율 적용 후 입력토크")]:
        p = sub.add_parser(key, help=desc, description=desc)
        for name in fields.split():
            opts = dict(required=True, type=float)
            if name in ("z","paths","sun","ring","planets","teeth"):
                opts["type"] = int
            if name == "teeth":
                opts["nargs"] = 4
            if name in ("hand","gear"):
                opts.update(type=str, choices=["RH","LH"] if name=="hand" else list("1234567R"))
            p.add_argument("--"+name.replace("_","-"), **opts)
    args = vars(cli.parse_args())
    fn = {"mesh":mesh,"simple":simple,"cst":cst,"a7":a7}[args.pop("mode")]
    try:
        need(all(isfinite(x) for x in args.values() if isinstance(x,float)), "유한한 값 필요")
        print(json.dumps(fn(**args), indent=2, allow_nan=False))
    except (ValueError, ArithmeticError) as e:
        cli.error(str(e))


if __name__ == "__main__":
    main()
