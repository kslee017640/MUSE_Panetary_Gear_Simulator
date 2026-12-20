"""Run from any working directory with Python 3."""
import unittest
from gear_check import solve, mesh, simple, cst, a7


class Review(unittest.TestCase):
    def test_overdetermined(self):
        self.assertEqual(solve([[1],[2]],[1,2]),[1])

    def test_tieup(self):
        with self.assertRaisesRegex(ValueError, "충돌"):
            solve([[1],[1]], [0,1])

    def test_free(self):
        with self.assertRaisesRegex(ValueError, "자유도"):
            solve([[1,1]], [1])

    def test_spur(self):
        m = mesh(2,40,0,20,'RH',100,4)
        self.assertEqual(m['Ft_N_each'],625)
        self.assertEqual(m['Fa_N_each'],0)

    def test_hand_load(self):
        def fa(h,t):
            return mesh(2,40,30,20,h,t,4)['Fa_N_each']
        self.assertAlmostEqual(fa('LH',100),312.5)
        self.assertEqual(fa('RH',100),-fa('LH',100))
        self.assertEqual(fa('RH',100),fa('LH',-100))
        self.assertEqual(fa('RH',0),0)

    def test_assembly(self):
        self.assertTrue(simple(24,72,4)['equal_spacing_phase'])
        self.assertFalse(simple(24,60,5)['equal_spacing_phase'])
        self.assertFalse(simple(24,61,5)['integer_planet'])

    def test_cst(self):
        for a,b,c,d in [(38,102,42,114),(30,90,36,108),(32,88,40,104)]:
            result = cst([a,b,c,d],100)
            for x,y in zip(result['i'],[1+b/a,1+b/a/(1+d/c),1,d/(d+c)]):
                self.assertAlmostEqual(x,y)
            self.assertAlmostEqual(result['B1_D1_abs_Nm'],100*b/a)
            self.assertLess(result['speed_S1_X_O_S2'][0][-1],0)

    def test_7speeds(self):
        for g,ratio,t4 in zip('1234567',[4.587021,2.596126,1.609756,1.158760,
                                         .832305,.652778,.566261],
                              [17461,6150,8369,2808,0,1632,3005]):
            row = a7(g,461.07 if g=='1' else 529.74,.60036)
            self.assertAlmostEqual(row['i_kinematic'],ratio,delta=5e-7)
            self.assertEqual(round(row['T4_N']),t4)

    def test_reverse(self):
        for coef,want in [(0,0),(.60036,-12630),(1,-21038)]:
            self.assertEqual(round(a7('R',555.54,coef)['T4_N']),want)

    def test_edited(self):
        self.assertEqual(round(a7('1',922.14,1)['T4_N']),34921)

    def test_invalid(self):
        with self.assertRaises(ValueError):
            cst([30,30,40,80],100)
        with self.assertRaises(ValueError):
            mesh(2,40,90,20,'RH',100,4)


if __name__ == '__main__':
    unittest.main()
