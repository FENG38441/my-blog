/**
 * 将 TopoJSON（world-atlas countries-110m）转换为精简 GeoJSON，供首屏 3D 地球绘制六边形边界用。
 *
 * 用法：
 *   node scripts/build-globe-geo.mjs <input-topojson> <output-geojson>
 *
 * 之所以自己实现解码而不引入 topojson-client：TopoJSON 的弧段编码（量化 + 增量）
 * 只有几步算术，手写解码可以避免为一次性构建任务增加运行时依赖。
 * 负弧索引 -i 表示取第 (-i - 1) 条弧并反向。
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error("用法: node scripts/build-globe-geo.mjs <input-topojson> <output-geojson>");
  process.exit(1);
}

const PRECISION = 2; // 保留 2 位小数 ≈ 1.1km，足够地球可视化，体积可减半

const topo = JSON.parse(readFileSync(resolve(input), "utf8"));
const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;

/** 解码单条弧：增量坐标累加后反量化为经纬度 */
function decodeArc(arc) {
  let x = 0;
  let y = 0;
  return arc.map(([dx, dy]) => {
    x += dx;
    y += dy;
    return [
      +(x * sx + tx).toFixed(PRECISION),
      +(y * sy + ty).toFixed(PRECISION),
    ];
  });
}

const arcs = topo.arcs.map(decodeArc);

/** 拼接一条环：多段弧首尾相接，去掉相邻重复点 */
function stitchArcs(arcIndices) {
  const ring = [];
  for (const idx of arcIndices) {
    let seg;
    if (idx < 0) {
      seg = arcs[~idx].slice().reverse();
    } else {
      seg = arcs[idx];
    }
    for (let i = ring.length ? 1 : 0; i < seg.length; i++) {
      ring.push(seg[i]);
    }
  }
  return ring;
}

function toPolygon(geom) {
  if (geom.type === "Polygon") {
    return { type: "Polygon", coordinates: geom.arcs.map(stitchArcs) };
  }
  if (geom.type === "MultiPolygon") {
    return {
      type: "MultiPolygon",
      coordinates: geom.arcs.map((poly) => poly.map(stitchArcs)),
    };
  }
  return null;
}

const features = [];
for (const geom of topo.objects.countries.geometries) {
  const geometry = toPolygon(geom);
  if (!geometry) continue;
  // 丢掉南极洲：六边形网格在极区会严重拉伸，视觉上是噪点
  const name = geom.properties?.name ?? "";
  if (name === "Antarctica") continue;
  features.push({
    type: "Feature",
    properties: { name },
    geometry,
  });
}

const geojson = { type: "FeatureCollection", features };
mkdirSync(dirname(resolve(output)), { recursive: true });
writeFileSync(resolve(output), JSON.stringify(geojson));

const kb = (JSON.stringify(geojson).length / 1024).toFixed(0);
console.log(`已生成 ${output}：${features.length} 个要素，约 ${kb} KB`);
