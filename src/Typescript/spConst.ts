import * as d3 from "d3";
import { ScatterPlot } from "./scatterPlot";
import { PlotProperties, Style } from "./style";

    export class SpConst {
        static readonly CONTINUOUS_CS: Record<string, (_t: number) => string> = {
            // From d3-scale.
            Viridis: d3.interpolateViridis,
            Inferno: d3.interpolateInferno,
            Magma: d3.interpolateMagma,
            Plasma: d3.interpolatePlasma,
            Warm: d3.interpolateWarm,
            Cool: d3.interpolateCool,
            Rainbow: d3.interpolateRainbow,
            CubehelixDefault: d3.interpolateCubehelixDefault,
            // From d3-scale-chromatic
            Blues: d3.interpolateBlues,
            Greens: d3.interpolateGreens,
            Greys: d3.interpolateGreys,
            Oranges: d3.interpolateOranges,
            Purples: d3.interpolatePurples,
            Reds: d3.interpolateReds,
            BuGn: d3.interpolateBuGn,
            BuPu: d3.interpolateBuPu,
            GnBu: d3.interpolateGnBu,
            OrRd: d3.interpolateOrRd,
            PuBuGn: d3.interpolatePuBuGn,
            PuBu: d3.interpolatePuBu,
            PuRd: d3.interpolatePuRd,
            RdBu: d3.interpolateRdBu,
            RdPu: d3.interpolateRdPu,
            YlGnBu: d3.interpolateYlGnBu,
            YlGn: d3.interpolateYlGn,
            YlOrBr: d3.interpolateYlOrBr,
            YlOrRd: d3.interpolateYlOrRd
        };

        static readonly CONTINUOUS_CS_IDS: string[] = Object.keys(SpConst.CONTINUOUS_CS);

        static readonly CATEGORIAL_CS: Record<string, d3.ScaleOrdinal<number, string>> = {
            Category10: d3.scaleOrdinal<number, string>(d3.schemeCategory10),
            Accent: d3.scaleOrdinal<number, string>(d3.schemeAccent),
            Dark2: d3.scaleOrdinal<number, string>(d3.schemeDark2),
            Paired: d3.scaleOrdinal<number, string>(d3.schemePaired),
            Set1: d3.scaleOrdinal<number, string>(d3.schemeSet1)
        };

        static readonly CATEGORIAL_CS_IDS: string[] = Object.keys(SpConst.CATEGORIAL_CS);

        static readonly dblClickDelay = 350;

        static readonly histogramRep = {
            key: "histogramRep",
            label: "Histogram"
        }

        static readonly densityRep = {
            key: "densityRep",
            label: "Density Plot"
        }

        static readonly distribRepList = [SpConst.histogramRep, SpConst.densityRep];

        static readonly tooltipMouse = {
            key: "tooltip",
            label: "Tooltip"
        }

        static readonly filterMouse = {
            key: "filter",
            label: "Filter"
        }

        static readonly zoomMouse = {
            key: "zoom",
            label: "Zoom"
        }

        static readonly mouseModeList = [SpConst.tooltipMouse, SpConst.filterMouse, SpConst.zoomMouse];

        static readonly CAT_RATIO = 4;
    }

    export type SlidersPosition = {
        dimCount?: number;
        xStartingDimIndex?: number;
        yStartingDimIndex?: number;
    };

    /** [min, max] */
    export type Cutoff = [number, number];

    /** [xCutoff, yCutoff] */
    export type XYCutoff = [Cutoff | null, Cutoff | null];

    export type SpCutoffs = {
        xDim: string
        yDim: string
        xyCutoffs: XYCutoff[]
    }

    export type SpmConfig = {
        data: d3.DSVRowArray<string>;
        rowLabels: string[] | null | undefined;
        categorical: ((string | number)[] | null | undefined)[] | null | undefined;
        inputColumns: boolean[] | null | undefined;
        keptColumns: boolean[] | null | undefined;
        cutoffs: SpCutoffs[] | null | undefined;
        zAxisDim: string | null | undefined;
        distribType: number | null | undefined;
        corrPlotType: string | null | undefined;
        corrPlotCS: string | null | undefined;
        regressionType: number | null | undefined;
        rotateTitle: boolean | null | undefined;
        columnLabels: string[] | null | undefined;
        continuousCS: string | null | undefined;
        categoricalCS: string | null | undefined;
        mouseMode: string | null | undefined;
        controlWidgets: boolean | null | undefined;
        cssRules: Record<string, string | string[]> | null | undefined;
        plotProperties: PlotProperties;
        slidersPosition: SlidersPosition | null | undefined;
    };

    export type MspConfig = {
        data: d3.DSVRowArray<string>;
        rowLabels: string[] | null | undefined;
        categorical: ((string | number)[] | null | undefined)[] | null | undefined;
        inputColumns: boolean[] | null | undefined;
        keptColumns: boolean[] | null | undefined;
        cutoffs: SpCutoffs[] | null | undefined;
        xAxisDim: string[] | string | null | undefined;
        yAxisDim: string[] | string | null | undefined;
        zAxisDim: (string | null)[] | string | null | undefined;
        visiblePlots: boolean[] | null | undefined;
        distribType: number | null | undefined;
        regressionType: number | null | undefined;
        columnLabels: string[] | null | undefined;
        continuousCS: string | null | undefined;
        categoricalCS: string | null | undefined;
        mouseMode: string | null | undefined;
        legendVisibility: boolean | null | undefined;
        visibilityPadId: string | null | undefined;
        selectionPadId: string | null | undefined;
        controlWidgets: boolean | null | undefined;
        cssRules: Record<string, string | string[]> | null | undefined;
        plotProperties: PlotProperties;
    };

    export type Row = Record<string, number>;

    export type PlotConfig = {
        bindto: string;
        index: number;
        row: number;
        col: number;
        regressionType: number;
        mouseMode: string;
        continuousCsId: string;
        categoricalCsId: string;
        distribVisibility: boolean;
        distribType: number;
        corrPlotType: string;
        corrPlotCsId: string;
        axisVisibility: { 
            xTitle: boolean; 
            xValues: boolean; 
            yTitle: boolean; 
            yValues: boolean;
        },
        style: Style
    }

    export type Orientation = string;

    export type UpdateType = number;

    /** [[left, top][right, bottom]] */
    export type BrushSelection = [[number, number], [number, number]];

    export type BrushDef = {
        id: number;
        brush: d3.BrushBehavior<unknown>;
        initialXYCutoff: XYCutoff | undefined;
    };

    export type HlPointEvent = {
        pointIndex: number | null,
        scatterPlot: ScatterPlot
    };