"""구조 그림(docs/images/architecture.png)을 만든다.

실행: python3 docs/architecture.py
macOS의 Chrome이 필요하다. 다른 위치에 있으면 CHROME 환경 변수로 알려 준다.
"""
import os
import subprocess
import tempfile
from pathlib import Path

DOCS = Path(__file__).resolve().parent
FONT = DOCS.parent / "frontend/src/fonts/PretendardVariable.woff2"
OUTPUT = DOCS / "images/architecture.png"
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")

# 남색, 파란색, 회색 글자, 테두리
N="#1B2154";B="#2F4BFF";G="#5E6685";L="#E3E7F2"
W,H=1500,640
xs=[30,440,800,1160]; cw=[250,250,250,250]
o=[]
a=o.append
def t(x,y,s,size,w,c,anchor="middle"): a(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{c}" text-anchor="{anchor}">{s}</text>')
a(f'<rect x="405" y="30" width="1040" height="580" rx="36" fill="#F3F5FC"/>')
t(440,84,"Docker Compose로 함께 실행",28,700,G,"start")
names=["브라우저","Next.js","Spring Boot","MySQL"]
subs=["사용자","화면 서버","백엔드","DB"]
desc=[["예매 버튼을 누르고","결과를 본다"],["화면을 보여 주고","요청을 전달한다"],["1,000명의 예매를","동시에 실행한다"],["좌석을 잠그고","예매를 저장한다"]]
top=120;ch=460
for i in range(4):
    x,w=xs[i],cw[i]; c=x+w/2
    a(f'<rect x="{x}" y="{top}" width="{w}" height="{ch}" rx="28" fill="#fff" stroke="{L}" stroke-width="3"/>')
    t(c,top+242,names[i],38,800,N); t(c,top+288,subs[i],27,600,B)
    for k,s in enumerate(desc[i]): t(c,top+362+k*40,s,28,500,G)
iy=top+106
# 브라우저 아이콘
c=xs[0]+cw[0]/2
a(f'<rect x="{c-68}" y="{iy-50}" width="136" height="100" rx="14" fill="{N}"/><rect x="{c-60}" y="{iy-26}" width="120" height="68" rx="8" fill="#fff"/>')
for k in range(3): a(f'<circle cx="{c-52+k*15}" cy="{iy-38}" r="4" fill="#fff"/>')
a(f'<rect x="{c-38}" y="{iy-6}" width="76" height="28" rx="14" fill="{B}"/>')
# Next.js 아이콘: 무대와 좌석
c=xs[1]+cw[1]/2
a(f'<path d="M{c-60} {iy-50}H{c+60}L{c+68} {iy-30}Q{c} {iy-18} {c-68} {iy-30}Z" fill="{N}"/>')
for r in range(2):
    for k in range(4): a(f'<rect x="{c-62+k*33}" y="{iy-8+r*32}" width="25" height="25" rx="8" fill="{B}"/>')
# Spring Boot 아이콘: 동시에 예매하는 사람들
c=xs[2]+cw[2]/2
for r in range(5):
    for k in range(7): a(f'<circle cx="{c-60+k*20}" cy="{iy-42+r*21}" r="7" fill="{B if (r*7+k)%3 else N}"/>')
# MySQL 아이콘: DB와 자물쇠
c=xs[3]+cw[3]/2
a(f'<path d="M{c-52} {iy-34}V{iy+34}A52 17 0 0 0 {c+52} {iy+34}V{iy-34}Z" fill="{N}"/><ellipse cx="{c}" cy="{iy-34}" rx="52" ry="17" fill="#8E9BE8"/>')
a(f'<path d="M{c-13} {iy+8}V{iy-1}A13 13 0 0 1 {c+13} {iy-1}V{iy+8}" fill="none" stroke="#fff" stroke-width="6"/><rect x="{c-21}" y="{iy+6}" width="42" height="31" rx="7" fill="#fff"/>')
# 화살표: 파란색은 요청, 회색은 결과
def arrow(x1,x2,y,col):
    d=1 if x2>x1 else -1
    a(f'<path d="M{x1} {y}H{x2-d*6}" stroke="{col}" stroke-width="6" stroke-linecap="round"/><path d="M{x2-d*20} {y-14}L{x2-d*4} {y}L{x2-d*20} {y+14}" fill="none" stroke="{col}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>')
for i in range(3):
    x1=xs[i]+cw[i]+16; x2=xs[i+1]-16; m=(x1+x2)/2
    if i==0: m=338
    t(m,top+166,"요청",28,700,B); arrow(x1,x2,top+196,B)
    arrow(x2,x1,top+246,"#A9B1CC"); t(m,top+294,"결과",28,700,G)

svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">' + "".join(o) + "</svg>"
style = f"@font-face{{font-family:P;src:url({FONT.as_uri()});font-weight:45 920}}body{{margin:0;background:#fff}}svg{{display:block;font-family:P}}"

# SVG를 Chrome으로 열어 두 배 크기의 PNG로 저장한다.
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
    page = Path(tmp) / "architecture.html"
    page.write_text(f"<meta charset=utf-8><style>{style}</style>{svg}", encoding="utf-8")
    subprocess.run([
        CHROME, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp}/chrome",
        "--allow-file-access-from-files", "--force-device-scale-factor=2",
        f"--window-size={W},{H}", "--virtual-time-budget=3000",
        f"--screenshot={OUTPUT}", page.as_uri(),
    ], check=True, stderr=subprocess.DEVNULL)
print(f"저장했다: {OUTPUT}")
