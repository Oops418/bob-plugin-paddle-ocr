import type { Data, OcrQuery } from "@bob-translate/types";

export type PaddleJobResponse = {
  data?: {
    jobId?: string;
  };
  errorMsg?: string;
};

export type PaddleJobState = "pending" | "running" | "done" | "failed";

export type PaddleJobResultResponse = {
  data?: {
    state?: PaddleJobState;
    errorMsg?: string;
    extractProgress?: {
      totalPages?: number;
      extractedPages?: number;
      startTime?: string;
      endTime?: string;
    };
    resultUrl?: {
      jsonUrl?: string;
    };
  };
  errorMsg?: string;
};

export type PaddleExtractProgress = NonNullable<
  PaddleJobResultResponse["data"]
>["extractProgress"];

export type JsonlLine = {
  result?: PaddleResult;
};

export type PaddleResult = {
  layoutParsingResults?: LayoutParsingResult[];
  dataInfo?: {
    width?: number;
    height?: number;
  };
};

export type LayoutParsingResult = {
  prunedResult?: {
    width?: number;
    height?: number;
    parsing_res_list?: ParsingBlock[];
  };
  markdown?: {
    text?: string;
  };
};

export type ParsingBlock = {
  block_label?: string;
  block_content?: string;
  block_bbox?: number[];
  block_id?: number;
  block_order?: number;
  group_id?: number;
  block_polygon_points?: number[][];
};

export type RecognizeParams = {
  image: Data;
  from: OcrQuery["detectFrom"];
  model: string;
  token: string;
};
