# Split a painted still into 2.5D layers for parallax: the subject (BiRefNet-lite matting, MIT) on a transparent
# full-size layer, and the background with the subject painted out (OpenCV inpaint) so the camera can move the two
# at different speeds without a hole showing. CPU only, ~10 s per image.
# Usage: python3 -I tools/layers25d.py <in.png|jpg> <out_dir> <id> [--grow 14]
#   → <out_dir>/<id>-bg.jpg, <out_dir>/<id>-fg.webp (same size as the input), prints the subject's bbox in 0..1
import sys, os
import numpy as np, cv2, onnxruntime as ort
from huggingface_hub import hf_hub_download

src, out_dir, ident = sys.argv[1:4]
grow = int(sys.argv[sys.argv.index("--grow") + 1]) if "--grow" in sys.argv else 14
os.makedirs(out_dir, exist_ok=True)
img = cv2.imread(src, cv2.IMREAD_COLOR)
H, W = img.shape[:2]

model = hf_hub_download("onnx-community/BiRefNet_lite-ONNX", "onnx/model.onnx")
sess = ort.InferenceSession(model, providers=["CPUExecutionProvider"])
x = cv2.resize(cv2.cvtColor(img, cv2.COLOR_BGR2RGB), (1024, 1024), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
x = x.transpose(2, 0, 1)[None].astype(np.float32)
pred = sess.run(None, {sess.get_inputs()[0].name: x})[-1][0, 0]
alpha = 1 / (1 + np.exp(-pred))
alpha = cv2.resize(alpha.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
alpha = np.clip((alpha - 0.08) / 0.84, 0, 1)

# foreground layer: the subject with a soft edge
a8 = (alpha * 255).astype(np.uint8)
fg = np.dstack([img, a8])
cv2.imwrite(os.path.join(out_dir, f"{ident}-fg.webp"), fg, [cv2.IMWRITE_WEBP_QUALITY, 92])

# background: paint the (grown) subject out at reduced size, then upscale the fill into the hole only
m = (alpha > 0.15).astype(np.uint8) * 255
m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grow * 2 + 1, grow * 2 + 1)))
s = 0.35
small = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
ms = cv2.resize(m, (small.shape[1], small.shape[0]), interpolation=cv2.INTER_NEAREST)
fill = cv2.inpaint(small, ms, 9, cv2.INPAINT_TELEA)
fill = cv2.GaussianBlur(fill, (0, 0), 2.2)
fill = cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC)
mf = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 6)[..., None]
bg = (img * (1 - mf) + fill * mf).astype(np.uint8)
cv2.imwrite(os.path.join(out_dir, f"{ident}-bg.jpg"), bg, [cv2.IMWRITE_JPEG_QUALITY, 90])

ys, xs = np.where(alpha > 0.5)
if len(xs):
    print(f"{ident} {W}x{H} subject bbox x {xs.min()/W:.2f}-{xs.max()/W:.2f} y {ys.min()/H:.2f}-{ys.max()/H:.2f} area {len(xs)/(W*H):.3f}")
else:
    print(f"{ident} {W}x{H} no subject found")
