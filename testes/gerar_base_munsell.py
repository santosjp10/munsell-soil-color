import json, warnings, numpy as np, colour
warnings.filterwarnings("ignore")
D65 = colour.CCS_ILLUMINANTS['CIE 1931 2 Degree Standard Observer']['D65']
C   = colour.CCS_ILLUMINANTS['CIE 1931 2 Degree Standard Observer']['C']
def to_lab_d65(xyY):
    XYZ = colour.xyY_to_XYZ(xyY)
    XYZ = colour.chromatic_adaptation(XYZ, colour.xy_to_XYZ(C), colour.xy_to_XYZ(D65), method='Von Kries', transform='Bradford')
    return colour.XYZ_to_Lab(XYZ, D65)
hues_soil = ['10R','2.5YR','5YR','7.5YR','10YR','2.5Y','5Y']
hues_gley = ['10Y','5GY','10GY','5G','10G','5BG','10BG','5B','10B','5PB']
values = [2,2.5,3,4,5,6,7,8]; chromas=[1,2,3,4,6,8]
def maxchroma(v):
    return {2:2,2.5:3}.get(v, 8)
chips=[]; skipped=0
def add(h,v,c):
    global skipped
    s=f"{h} {v:g}/{c:g}"
    try:
        xyY = colour.munsell_colour_to_xyY(s)
    except Exception as e:
        skipped+=1; return
    if not np.all(np.isfinite(xyY)): skipped+=1; return
    L,a,b = to_lab_d65(xyY)
    chips.append([s, round(float(L),2), round(float(a),2), round(float(b),2)])
for h in hues_soil:
    for v in values:
        for c in chromas:
            if c>maxchroma(v): continue
            if v==8 and c>6: continue
            add(h,v,c)
for h in hues_gley:
    for v in [2.5,3,4,5,6,7,8]:
        add(h,v,1)
# neutros
for v in [2,2.5,3,4,5,6,7,8,9.5]:
    Y = float(colour.munsell_colour_to_xyY(f"N{v:g}")[2])
    XYZ = np.array([Y*D65[0]/D65[1], Y, Y*(1-D65[0]-D65[1])/D65[1]])
    L,a,b = colour.XYZ_to_Lab(XYZ, D65)
    chips.append([f"N {v:g}/", round(float(L),2), 0.0, 0.0])
print(len(chips),"chips; ignorados:",skipped)
# ColorChecker -> XYZ D65 (Bradford)
cc = colour.CCS_COLOURCHECKERS['ColorChecker 2005']
ill = cc.illuminant
names=list(cc.data.keys())
xyz=[]
for n in names:
    XYZ = colour.xyY_to_XYZ(cc.data[n])
    XYZ = colour.chromatic_adaptation(XYZ, colour.xy_to_XYZ(ill), colour.xy_to_XYZ(D65), method='Von Kries', transform='Bradford')
    xyz.append([round(float(x),5) for x in XYZ])
print(names[0],names[18],names[23], cc.illuminant)
json.dump({"chips":chips,"cc_names":names,"cc_xyz":xyz}, open('dados_munsell_colorchecker.json','w'))
# checagens
d={c[0]:c for c in chips}
for k in ['10YR 5/6','5YR 5/8','2.5YR 4/8','10YR 8/2','N 5/','10YR 3/1']:
    print(k, d.get(k))
print('CC white', xyz[18], colour.XYZ_to_Lab(np.array(xyz[18]),D65))
print('CC black', xyz[23], colour.XYZ_to_Lab(np.array(xyz[23]),D65))
