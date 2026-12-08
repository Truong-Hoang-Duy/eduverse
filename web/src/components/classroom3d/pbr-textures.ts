"use client";

import * as THREE from "three";

import type { TimeOfDay } from "@/lib/classroom3d/types";

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface SkyscraperFacadeTextures {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const pbrCache = new Map<string, PbrTextureSet>();
let skyscraperCache: SkyscraperFacadeTextures | null = null;

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Chuyển một bản đồ độ cao (heightCanvas grayscale 0..255) thành Normal Map RGB chuẩn Tangent-Space
 * để mặt đá, gạch lát, thảm cỏ và ván gỗ nổi khối 3D thật dưới ánh nắng xiên!
 */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext("2d");
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const dstCtx = out.getContext("2d");

  if (srcCtx && dstCtx) {
    const src = srcCtx.getImageData(0, 0, w, h).data;
    const img = dstCtx.createImageData(w, h);
    const dst = img.data;
    const sample = (x: number, y: number) => {
      const wx = ((x % w) + w) % w;
      const wy = ((y % h) + h) % h;
      return src[(wy * w + wx) * 4] / 255;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
        const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
        const nx = -dx;
        const ny = dy;
        const nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        const idx = (y * w + x) * 4;
        dst[idx] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
        dst[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
        dst[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
        dst[idx + 3] = 255;
      }
    }
    dstCtx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(out);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function configureRepeatTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  srgb: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

/** 1. Đá Cẩm Thạch / Travertine Resort cao cấp (sàn Hồ bơi, Triển lãm, Sân thượng). */
export function getTravertineMarblePBR(
  repeatX: number = 10,
  repeatY: number = 8
): PbrTextureSet {
  const key = `marble:${repeatX}x${repeatY}`;
  const hit = pbrCache.get(key);
  if (hit) return hit;

  const size = 256;
  const albedo = document.createElement("canvas");
  const height = document.createElement("canvas");
  const rough = document.createElement("canvas");
  albedo.width = height.width = rough.width = size;
  albedo.height = height.height = rough.height = size;

  const aCtx = albedo.getContext("2d");
  const hCtx = height.getContext("2d");
  const rCtx = rough.getContext("2d");

  if (aCtx && hCtx && rCtx) {
    aCtx.fillStyle = "#F3ECE1";
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = "#EAEAEA";
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#484848"; // bóng mịn ~0.28 roughness!
    rCtx.fillRect(0, 0, size, size);

    const tile = 64;
    for (let ty = 0; ty < 4; ty++) {
      for (let tx = 0; tx < 4; tx++) {
        const x0 = tx * tile;
        const y0 = ty * tile;
        const tone = Math.round((hash2d(tx + 3, ty + 7) - 0.5) * 14);
        aCtx.fillStyle = `rgb(${241 + tone}, ${233 + tone}, ${220 + tone})`;
        aCtx.fillRect(x0 + 2, y0 + 2, tile - 4, tile - 4);

        // Vân đá cẩm thạch tự nhiên mảnh nhẹ
        aCtx.strokeStyle = "rgba(186, 168, 145, 0.22)";
        aCtx.lineWidth = 1.4;
        aCtx.beginPath();
        aCtx.moveTo(x0 + 6, y0 + 14 + (tx % 2) * 18);
        aCtx.bezierCurveTo(
          x0 + 24,
          y0 + 34,
          x0 + 42,
          y0 + 18,
          x0 + tile - 6,
          y0 + 48
        );
        aCtx.stroke();

        // Khe mạch gạch lõm xuống trên HeightMap + nhám hơn trên RoughnessMap
        hCtx.strokeStyle = "#454545";
        hCtx.lineWidth = 3;
        hCtx.strokeRect(x0 + 0.5, y0 + 0.5, tile - 1, tile - 1);

        rCtx.strokeStyle = "#C8C8C8";
        rCtx.lineWidth = 3;
        rCtx.strokeRect(x0 + 0.5, y0 + 0.5, tile - 1, tile - 1);
      }
    }
  }

  const set: PbrTextureSet = {
    map: configureRepeatTexture(albedo, repeatX, repeatY, true),
    normalMap: heightCanvasToNormalTexture(height, 2.2, repeatX, repeatY),
    roughnessMap: configureRepeatTexture(rough, repeatX, repeatY, false),
  };
  pbrCache.set(key, set);
  return set;
}

/** 2. Thảm cỏ tự nhiên đa sắc độ có gợn ngọn cỏ 3D (Công viên, Sân bóng 3-5-7, Sân chơi). */
export function getLushGrassPBR(
  repeatX: number = 14,
  repeatY: number = 10,
  deepTone: boolean = false
): PbrTextureSet {
  const key = `grass:${repeatX}x${repeatY}:${deepTone}`;
  const hit = pbrCache.get(key);
  if (hit) return hit;

  const size = 256;
  const albedo = document.createElement("canvas");
  const height = document.createElement("canvas");
  const rough = document.createElement("canvas");
  albedo.width = height.width = rough.width = size;
  albedo.height = height.height = rough.height = size;

  const aCtx = albedo.getContext("2d");
  const hCtx = height.getContext("2d");
  const rCtx = rough.getContext("2d");

  if (aCtx && hCtx && rCtx) {
    aCtx.fillStyle = deepTone ? "#3E9B4F" : "#67B96E";
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = "#808080";
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#ADADAD";
    rCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 1600; i++) {
      const rx = hash2d(i, 1.3) * size;
      const ry = hash2d(i, 7.9) * size;
      const bladeH = 4 + hash2d(i, 3.7) * 6;
      const tilt = (hash2d(i, 5.1) - 0.5) * 3.5;
      const bright = hash2d(i, 9.2);

      aCtx.strokeStyle =
        bright > 0.6
          ? deepTone
            ? "rgba(116, 206, 118, 0.55)"
            : "rgba(154, 226, 138, 0.55)"
          : deepTone
            ? "rgba(42, 122, 58, 0.5)"
            : "rgba(74, 154, 82, 0.45)";
      aCtx.lineWidth = 1.4;
      aCtx.beginPath();
      aCtx.moveTo(rx, ry);
      aCtx.lineTo(rx + tilt, ry - bladeH);
      aCtx.stroke();

      const hVal = Math.round(95 + bright * 145);
      hCtx.strokeStyle = `rgb(${hVal},${hVal},${hVal})`;
      hCtx.lineWidth = 1.5;
      hCtx.beginPath();
      hCtx.moveTo(rx, ry);
      hCtx.lineTo(rx + tilt, ry - bladeH);
      hCtx.stroke();
    }
  }

  const set: PbrTextureSet = {
    map: configureRepeatTexture(albedo, repeatX, repeatY, true),
    normalMap: heightCanvasToNormalTexture(height, 1.85, repeatX, repeatY),
    roughnessMap: configureRepeatTexture(rough, repeatX, repeatY, false),
  };
  pbrCache.set(key, set);
  return set;
}

/** 3. Đá lát đường dạo ven biển & Công viên (Cobblestone Promenade PBR). */
export function getCobblestonePBR(
  repeatX: number = 8,
  repeatY: number = 8
): PbrTextureSet {
  const key = `cobble:${repeatX}x${repeatY}`;
  const hit = pbrCache.get(key);
  if (hit) return hit;

  const size = 256;
  const albedo = document.createElement("canvas");
  const height = document.createElement("canvas");
  const rough = document.createElement("canvas");
  albedo.width = height.width = rough.width = size;
  albedo.height = height.height = rough.height = size;

  const aCtx = albedo.getContext("2d");
  const hCtx = height.getContext("2d");
  const rCtx = rough.getContext("2d");

  if (aCtx && hCtx && rCtx) {
    aCtx.fillStyle = "#B8A68E";
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = "#363636";
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#B8B8B8";
    rCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const bh = size / rows;
    const bw = size / cols;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * bw + offset + 3;
        const y = r * bh + 3;
        const w = bw - 6;
        const h = bh - 6;
        const v = Math.round((hash2d(c + 11, r + 5) - 0.5) * 24);
        aCtx.fillStyle = `rgb(${228 + v}, ${212 + v}, ${188 + v})`;
        aCtx.beginPath();
        aCtx.roundRect(x, y, w, h, 6);
        aCtx.fill();

        hCtx.fillStyle = "#E6E6E6";
        hCtx.beginPath();
        hCtx.roundRect(x, y, w, h, 6);
        hCtx.fill();

        rCtx.fillStyle = "#686868";
        rCtx.beginPath();
        rCtx.roundRect(x, y, w, h, 6);
        rCtx.fill();
      }
    }
  }

  const set: PbrTextureSet = {
    map: configureRepeatTexture(albedo, repeatX, repeatY, true),
    normalMap: heightCanvasToNormalTexture(height, 2.6, repeatX, repeatY),
    roughnessMap: configureRepeatTexture(rough, repeatX, repeatY, false),
  };
  pbrCache.set(key, set);
  return set;
}

/** 4. Sàn Đá Bóng Phản Quang Neon (Wet Polished Terrazzo — Phòng Game Arcade, Lab AI, Hội trường, Đấu trường). */
export function getPolishedTerrazzoPBR(
  repeatX: number = 10,
  repeatY: number = 8
): PbrTextureSet {
  const key = `terrazzo:${repeatX}x${repeatY}`;
  const hit = pbrCache.get(key);
  if (hit) return hit;

  const size = 256;
  const albedo = document.createElement("canvas");
  const height = document.createElement("canvas");
  const rough = document.createElement("canvas");
  albedo.width = height.width = rough.width = size;
  albedo.height = height.height = rough.height = size;

  const aCtx = albedo.getContext("2d");
  const hCtx = height.getContext("2d");
  const rCtx = rough.getContext("2d");

  if (aCtx && hCtx && rCtx) {
    aCtx.fillStyle = "#182C3C";
    aCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = "#DCDCDC";
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#323232"; // độ bóng gương phản chiếu ánh đèn Neon!
    rCtx.fillRect(0, 0, size, size);

    const tile = 64;
    for (let y = 0; y < size; y += tile) {
      for (let x = 0; x < size; x += tile) {
        hCtx.strokeStyle = "#5A5A5A";
        hCtx.lineWidth = 2;
        hCtx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);

        aCtx.strokeStyle = "rgba(56, 189, 248, 0.16)";
        aCtx.lineWidth = 1.5;
        aCtx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);
      }
    }

    // Hạt đá Terrazzo ánh kim tinh tế
    for (let i = 0; i < 240; i++) {
      const px = hash2d(i, 2.1) * size;
      const py = hash2d(i, 8.4) * size;
      const rad = 1 + hash2d(i, 4.9) * 1.8;
      aCtx.fillStyle =
        i % 3 === 0 ? "rgba(94, 234, 212, 0.18)" : "rgba(226, 232, 240, 0.14)";
      aCtx.beginPath();
      aCtx.arc(px, py, rad, 0, Math.PI * 2);
      aCtx.fill();

      rCtx.fillStyle = i % 2 === 0 ? "#202020" : "#565656";
      rCtx.beginPath();
      rCtx.arc(px, py, rad * 2.2, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  const set: PbrTextureSet = {
    map: configureRepeatTexture(albedo, repeatX, repeatY, true),
    normalMap: heightCanvasToNormalTexture(height, 1.5, repeatX, repeatY),
    roughnessMap: configureRepeatTexture(rough, repeatX, repeatY, false),
  };
  pbrCache.set(key, set);
  return set;
}

/** 5. Normal + Roughness cho sàn ván gỗ sồi Satin Clearcoat (Phòng học, Thư viện, Cafe). */
export function getOakPlankNormalAndRoughness(
  repeatX: number = 6,
  repeatY: number = 5
): Pick<PbrTextureSet, "normalMap" | "roughnessMap"> {
  const key = `oak_nr:${repeatX}x${repeatY}`;
  const hit = pbrCache.get(key);
  if (hit) return hit;

  const size = 256;
  const dummyAlbedo = document.createElement("canvas");
  dummyAlbedo.width = dummyAlbedo.height = 16;
  const height = document.createElement("canvas");
  const rough = document.createElement("canvas");
  height.width = rough.width = size;
  height.height = rough.height = size;

  const hCtx = height.getContext("2d");
  const rCtx = rough.getContext("2d");

  if (hCtx && rCtx) {
    hCtx.fillStyle = "#E0E0E0";
    hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#5C5C5C";
    rCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const plankH = size / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * plankH;
      hCtx.fillStyle = "#4A4A4A";
      hCtx.fillRect(0, y, size, 2);
      rCtx.fillStyle = "#B8B8B8";
      rCtx.fillRect(0, y, size, 2);

      const seamX = ((r * 97 + 44) % (size - 40)) + 20;
      hCtx.fillRect(seamX, y, 2, plankH);
      rCtx.fillRect(seamX, y, 2, plankH);

      // Vân thớ gỗ mịn
      for (let g = 0; g < 5; g++) {
        const gy = y + 4 + g * (plankH / 5);
        hCtx.fillStyle = g % 2 === 0 ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.1)";
        hCtx.fillRect(0, gy, size, 1);
      }
    }
  }

  const set: PbrTextureSet = {
    map: configureRepeatTexture(dummyAlbedo, 1, 1, true),
    normalMap: heightCanvasToNormalTexture(height, 1.9, repeatX, repeatY),
    roughnessMap: configureRepeatTexture(rough, repeatX, repeatY, false),
  };
  pbrCache.set(key, set);
  return set;
}

/**
 * 6. Mặt kính Cao ốc Bờ biển Vice City (1 Texture vẽ hàng trăm ô kính phản quang & đèn Penthouse ấm áp — chỉ tốn 1 draw call/tòa!).
 */
export function getViceSkyscraperFacadeTextures(): SkyscraperFacadeTextures {
  if (skyscraperCache) return skyscraperCache;

  const w = 256;
  const h = 512;
  const albedo = document.createElement("canvas");
  const emissive = document.createElement("canvas");
  const rough = document.createElement("canvas");
  albedo.width = emissive.width = rough.width = w;
  albedo.height = emissive.height = rough.height = h;

  const aCtx = albedo.getContext("2d");
  const eCtx = emissive.getContext("2d");
  const rCtx = rough.getContext("2d");

  if (aCtx && eCtx && rCtx) {
    // Kính xanh sapphire - ngọc bích phản chiếu trời biển Miami/Vice
    const glassGrad = aCtx.createLinearGradient(0, 0, 0, h);
    glassGrad.addColorStop(0, "#8FD3E8");
    glassGrad.addColorStop(0.5, "#5CA9C9");
    glassGrad.addColorStop(1, "#387494");
    aCtx.fillStyle = glassGrad;
    aCtx.fillRect(0, 0, w, h);

    eCtx.fillStyle = "#000000";
    eCtx.fillRect(0, 0, w, h);

    rCtx.fillStyle = "#222222"; // Kính siêu bóng
    rCtx.fillRect(0, 0, w, h);

    const cols = 8;
    const rows = 24;
    const cw = w / cols;
    const rh = h / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const lit = hash2d(c * 3.1, r * 7.7);

        // Khung nhôm kiến trúc Art-Deco trắng kem
        aCtx.strokeStyle = "rgba(241, 245, 249, 0.65)";
        aCtx.lineWidth = 2.2;
        aCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);

        rCtx.strokeStyle = "#A0A0A0";
        rCtx.lineWidth = 2.2;
        rCtx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);

        // Ô cửa sổ Penthouse phát sáng vàng champagne / hồng Vice / xanh cyan lúc chiều & đêm
        if (lit > 0.56) {
          eCtx.fillStyle =
            lit > 0.9
              ? "#FF8FA3"
              : lit > 0.78
                ? "#7DD3FC"
                : "#FDE68A";
          eCtx.fillRect(x + 4, y + 4, cw - 8, rh - 8);
        }
      }
    }
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(emissive);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(rough);

  skyscraperCache = { map, emissiveMap, roughnessMap };
  return skyscraperCache;
}

/**
 * 7. Tạo HDRI Environment Map thủ tục bằng `THREE.PMREMGenerator` ngay trên GPU trình duyệt (0 KB tải mạng!).
 * Mọi mặt kính, kim loại, sàn đá bóng, màn hình OLED, vỏ máy Arcade & mặt nước tự động phản chiếu bầu trời + mặt trời Vice!
 */
export function buildProceduralViceIBL(
  gl: THREE.WebGLRenderer,
  timeOfDay: TimeOfDay
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(gl);
  pmrem.compileCubemapShader();

  const envScene = new THREE.Scene();

  // Vòm bầu trời phát sáng đa sắc cho Cubemap IBL
  const skyGeo = new THREE.SphereGeometry(40, 24, 16);
  const posAttr = skyGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);

  const topCol = new THREE.Color(
    timeOfDay === "studio_night"
      ? "#152C4A"
      : timeOfDay === "sunset"
        ? "#3B6EA5"
        : "#3898EC"
  );
  const horizonCol = new THREE.Color(
    timeOfDay === "studio_night"
      ? "#FF5E9E"
      : timeOfDay === "sunset"
        ? "#FF9A62"
        : "#DDF4FF"
  );
  const seaBounceCol = new THREE.Color(
    timeOfDay === "studio_night" ? "#0E3952" : "#22C1C3"
  );
  const tmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const ny = posAttr.getY(i) / 40; // -1..1
    if (ny >= 0) {
      tmp.copy(horizonCol).lerp(topCol, Math.pow(ny, 0.6));
    } else {
      tmp.copy(horizonCol).lerp(seaBounceCol, Math.min(1, -ny * 1.8));
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  skyGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  // Mặt trời cường độ cao tạo điểm nhấn Specular Highlight long lanh trên vật liệu bóng
  const sunGeo = new THREE.SphereGeometry(4.2, 12, 12);
  const sunMat = new THREE.MeshBasicMaterial({
    color:
      timeOfDay === "studio_night"
        ? new THREE.Color(2.2, 2.4, 3.2)
        : timeOfDay === "sunset"
          ? new THREE.Color(6.0, 3.4, 1.9)
          : new THREE.Color(5.5, 5.2, 4.5),
  });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.position.set(
    timeOfDay === "sunset" ? -24 : 22,
    timeOfDay === "sunset" ? 9 : 19,
    -26
  );
  envScene.add(sunMesh);

  // Tấm hắt sáng Neon hồng/cyan kiểu Vice City cho buổi chiều hoàng hôn & đêm
  if (timeOfDay !== "morning") {
    const neonGeo = new THREE.SphereGeometry(3.2, 10, 10);
    const neonMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(3.2, 1.1, 2.4),
    });
    const neonMesh = new THREE.Mesh(neonGeo, neonMat);
    neonMesh.position.set(24, 6, 20);
    envScene.add(neonMesh);
  }

  const renderTarget = pmrem.fromScene(envScene, 0.035);

  skyGeo.dispose();
  skyMat.dispose();
  sunGeo.dispose();
  sunMat.dispose();
  pmrem.dispose();

  return renderTarget.texture;
}
