import { ScatterPlotMatrix } from "./scatterPlotMatrix";
import { MultipleScatterPlot } from "./multipleScatterPlot";
import { SpConst } from "./spConst";
import * as d3 from "d3";

// @ts-ignore
window.ScatterPlotMatrix = ScatterPlotMatrix;
// @ts-ignore
window.MultipleScatterPlot = MultipleScatterPlot;
// @ts-ignore
window.SpConst = SpConst;
window.d3 = d3;

export {d3};
export {ScatterPlotMatrix};
export {MultipleScatterPlot};