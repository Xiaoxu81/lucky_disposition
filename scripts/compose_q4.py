from PIL import Image

# Load exported layer images with their PSD positions
layers = [
    ('tmp/psd-q4/1_7.png', 2667, 1369, 'A-img'),
    ('tmp/psd-q4/A_6.png', 2618, 1380, 'A-text'),
    ('tmp/psd-q4/2_2.png', 3459, 1376, 'B-img'),
    ('tmp/psd-q4/B_5.png', 3389, 1381, 'B-text'),
    ('tmp/psd-q4/3_1.png', 2626, 2218, 'C-img'),
    ('tmp/psd-q4/C_4.png', 2625, 2241, 'C-text'),
    ('tmp/psd-q4/4_0.png', 3474, 2233, 'D-img'),
    ('tmp/psd-q4/D_3.png', 3389, 2243, 'D-text'),
]

min_x = min(x for _, x, _, _ in layers)
min_y = min(y for _, _, y, _ in layers)
max_x = max(x + Image.open(path).width for path, x, _, _ in layers)
max_y = max(y + Image.open(path).height for path, _, y, _ in layers)

width = max_x - min_x
height = max_y - min_y

print(f'Composing {width}x{height} canvas')

canvas = Image.new('RGBA', (width, height), (0, 0, 0, 0))

for path, x, y, name in layers:
    img = Image.open(path)
    canvas.paste(img, (x - min_x, y - min_y), img)
    print(f'Pasted {name} at ({x - min_x}, {y - min_y})')

canvas.save('tmp/psd-q4/q4_composite.png')
print('Saved tmp/psd-q4/q4_composite.png')
