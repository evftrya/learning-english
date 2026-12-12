
from pathlib import Path
import shutil

ROOT = Path(r"C:\APRIBADI\EVI FITRIYA\OWNS PROJECT\ENGLISH")

for file in list(ROOT.iterdir()):

    if not file.is_file():
        continue

    parts = file.stem.split()

    # Lewati file tanpa spasi
    if len(parts) <= 1:
        continue

    # Folder tujuan
    folders = parts[:-1]
    new_filename = parts[-1] + file.suffix

    destination = ROOT.joinpath(*folders, new_filename)

    # Folder yang sudah ada akan digunakan
    # Folder yang belum ada akan dibuat
    destination.parent.mkdir(parents=True, exist_ok=True)

    # Jangan timpa file yang sudah ada
    if destination.exists():
        print(f"SKIP: {file.name} (file tujuan sudah ada)")
        continue

    shutil.move(str(file), str(destination))

    print(f"MOVED: {file.name} -> {destination.relative_to(ROOT)}")

print("Selesai!")
