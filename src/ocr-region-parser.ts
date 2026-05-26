import type { OcrBoundingBox, OcrRegionInfo } from "@bob-translate/types";
import type { PaddleResult, ParsingBlock } from "./types.ts";

export function parseRegionInfos(results: PaddleResult[]): OcrRegionInfo[] {
  const regions: OcrRegionInfo[] = [];

  for (const result of results) {
    for (const layoutResult of result.layoutParsingResults ?? []) {
      const width = layoutResult.prunedResult?.width ?? result.dataInfo?.width;
      const height = layoutResult.prunedResult?.height ??
        result.dataInfo?.height;
      const blocks = layoutResult.prunedResult?.parsing_res_list ?? [];

      for (const block of sortBlocks(blocks)) {
        const text = block.block_content?.trim();
        if (!text) continue;

        const boundingBox = toBoundingBox(block, width, height);
        regions.push({
          ...(boundingBox ? { boundingBox } : {}),
          paragraphInfos: [
            {
              ...(boundingBox ? { boundingBox } : {}),
              texts: [
                {
                  ...(boundingBox ? { boundingBox } : {}),
                  text,
                },
              ],
            },
          ],
        });
      }
    }
  }

  return regions;
}

function sortBlocks(blocks: ParsingBlock[]): ParsingBlock[] {
  return [...blocks].sort((a, b) => {
    const orderA = a.block_order ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.block_order ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;

    const idA = a.block_id ?? Number.MAX_SAFE_INTEGER;
    const idB = b.block_id ?? Number.MAX_SAFE_INTEGER;
    return idA - idB;
  });
}

function toBoundingBox(
  block: ParsingBlock,
  width?: number,
  height?: number,
): OcrBoundingBox | undefined {
  if (!width || !height) return undefined;

  const points = normalizePolygon(block.block_polygon_points, width, height);
  if (points) {
    return { points };
  }

  const bbox = block.block_bbox;
  if (!bbox || bbox.length < 4) return undefined;

  const [left, top, right, bottom] = bbox;
  return {
    points: [
      normalizePoint(left, top, width, height),
      normalizePoint(right, top, width, height),
      normalizePoint(right, bottom, width, height),
      normalizePoint(left, bottom, width, height),
    ],
  };
}

function normalizePolygon(
  polygon: number[][] | undefined,
  width: number,
  height: number,
): OcrBoundingBox["points"] | undefined {
  if (!polygon || polygon.length < 4) return undefined;

  const firstFour = polygon.slice(0, 4);
  if (!firstFour.every((point) => point.length >= 2)) return undefined;

  return [
    normalizePoint(firstFour[0][0], firstFour[0][1], width, height),
    normalizePoint(firstFour[1][0], firstFour[1][1], width, height),
    normalizePoint(firstFour[2][0], firstFour[2][1], width, height),
    normalizePoint(firstFour[3][0], firstFour[3][1], width, height),
  ];
}

function normalizePoint(x: number, y: number, width: number, height: number) {
  return {
    x: clamp(x / width),
    y: clamp(y / height),
  };
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}
