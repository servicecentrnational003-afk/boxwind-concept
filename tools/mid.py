"""img/rise -> img/rise-m: 1408x792 frames with a 198 px mask strip; the clip itself was filmed at 720p."""
import os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
def one(f):
    im = Image.open('img/rise/' + f).convert('RGB'); o = Image.new('RGB', (1408, 990))
    o.paste(im.crop((0, 0, 1920, 1080)).resize((1408, 792), Image.LANCZOS), (0, 0)); o.paste(im.crop((0, 1080, 1920, 1350)).resize((1408, 198), Image.BILINEAR), (0, 792))
    o.save('img/rise-m/' + f, quality=74, method=4)
if __name__ == '__main__':
    os.makedirs('img/rise-m', exist_ok=True)
    with ProcessPoolExecutor(6) as p: print(len(list(p.map(one, sorted(os.listdir('img/rise')), chunksize=4))))
