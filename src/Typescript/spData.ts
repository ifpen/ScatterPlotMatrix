import * as d3 from "d3";
import { Column } from "./column";
import { RowFilter } from "./rowFilter";
import { Row, SpmConfig, MspConfig, SpConst, SpCutoffs, XYCutoff, Cutoff } from "./spConst";
import { ScatterPlot } from "./scatterPlot";

    export class SpData {
        static readonly PLOT_EVENT = "plotEvent";
    
        static readonly ROW_FILTER_EVENT = "rowFilterEvent";

        static readonly HL_POINT_EVENT = "hlPointEvent";

        static readonly MOUSE_OVER_POINT_EVENT = "mouseOverPointEvent";

        static readonly HL_GRAPH_EVENT = "hlGraphEvent";

        static readonly CUTOFF_EVENT = "cutoffChange";
    
        static readonly POINT_CLICK_EVENT = "pointClicked";
    
        dimensions: string[] = [];

        rowLabels: string[] | null | undefined = null;

        sampleData: Row[] = [];

        cutSampleData: Row[] | null = null;

        columns: Record<string, Column> = {}; // Column for each dimension

        jitterXValues: number[] = [];

        jitterYValues: number[] = [];

        cutRows: boolean[] = [];

        hlPointIndex: number | null = null;

        dispatch = d3.dispatch<EventTarget>(SpData.PLOT_EVENT, SpData.ROW_FILTER_EVENT, SpData.HL_POINT_EVENT, SpData.MOUSE_OVER_POINT_EVENT, SpData.HL_GRAPH_EVENT);

        /** Map which associates to a x axis dim a map which associates to a y axis dim a 'RowFilter' (a list of couples of cutoffs) */
        rowFilterMap: Map<string, Map<string, RowFilter>> = new Map();

        // eslint-disable-next-line max-lines-per-function
        constructor(config: SpmConfig | MspConfig) {
            this.rowLabels = config.rowLabels;

            const thisData = this;

            SpData.checkData(config);
            SpData.checkCategorical(config);
            SpData.checkColumnLabels(config);
            SpData.checkInputColumns(config);

            // Init 'sampleData'
            this.sampleData = [];
            config.data.forEach(function(r) {
                const curRow: Row = {};
                config.data.columns.forEach((dim, i) => {
                    const categories = Array.isArray(config.categorical)
                        ? config.categorical[i]
                        : null;
                    const cellValue = r[dim];
                    if (typeof cellValue === "undefined") {
                        curRow[dim] = NaN;
                    }
                    else if (categories) {
                        let catIndex = categories.indexOf(cellValue.toString());
                        if (catIndex === -1) {
                            catIndex = categories.indexOf(+cellValue);
                        }
                        curRow[dim] = (catIndex === -1) ? NaN : catIndex;
                    }
                    else {
                        curRow[dim] = +cellValue;
                    }
                });
                thisData.sampleData.push(curRow);
            });

            // Init cutoffs
            if (!this.checkCutoffs(config.cutoffs)) {
                config.cutoffs = null;
            }
            if (Array.isArray(config.cutoffs)) {
                config.cutoffs.forEach(spCutoffs => {
                    this.setXYCutoffs(spCutoffs.xDim, spCutoffs.yDim, spCutoffs.xyCutoffs);
                });
            }

            // Build 'Column' instances and init jitter values
            const allDimensions = Object.keys(this.sampleData[0]);
            const nanColumns = allDimensions.map(dim => this.sampleData.every(row => isNaN(row[dim])))

            this.dimensions = allDimensions.filter(
                (_dim, i) => !(nanColumns[i] || (Array.isArray(config.keptColumns) && !config.keptColumns[i]))
            );

            allDimensions.forEach((dim, i) => {
                const isInput = Array.isArray(config.inputColumns) ? config.inputColumns[i] : true;
                this.columns[dim] = new Column(
                    dim,
                    i,
                    this,
                    Array.isArray(config.columnLabels) ? config.columnLabels[i] : dim,
                    Array.isArray(config.categorical) ? config.categorical[i] : null,
                    isInput ? Column.INPUT : Column.OUTPUT
                );
                if (this.columns[dim].categories !== null && !thisData.jitterXValues.length) {
                    thisData.jitterXValues = this.sampleData
                        .map(_row => (Math.random() - 0.5) / SpConst.CAT_RATIO);
                    thisData.jitterYValues = this.sampleData
                        .map(_row => (Math.random() - 0.5) / SpConst.CAT_RATIO);
                }
            });
        }

        private static checkData(config: SpmConfig | MspConfig) {
            if (!Array.isArray(config.data)) {
                throw new Error("given dataset is not a D3 friendly (row-oriented) data");
            }
            if (config.data.length === 0) {
                throw new Error("given dataset contains no line)");
            }

            if (typeof config.data.columns === "undefined") {
                config.data.columns = Object.keys(config.data[0]);
            }
        }

        private static checkCategorical(config: SpmConfig | MspConfig) {
            if (config.categorical) {
                if (Array.isArray(config.categorical)) {
                    if (config.categorical.length !== config.data.columns.length) {
                        console.error("Length of 'categorical' must be equal to the number of columns of 'data'");
                        config.categorical = null;
                    }
                }
                else {
                    console.error("'categorical' must be an array");
                    config.categorical = null;
                }
            }
        }

        private static checkColumnLabels(config: SpmConfig | MspConfig) {
            if (config.columnLabels) {
                if (Array.isArray(config.columnLabels)) {
                    if (config.columnLabels.length !== config.data.columns.length) {
                        console.error("Length of 'columnLabels' must be equal to the number of columns of 'data'");
                        config.columnLabels = null;
                    }
                }
                else {
                    console.error("'columnLabels' must be an array");
                    config.columnLabels = null;
                }
            }
        }

        private static checkInputColumns(config: SpmConfig | MspConfig) {
            if (config.inputColumns) {
                if (Array.isArray(config.inputColumns)) {
                    if (config.inputColumns.length !== config.data.columns.length) {
                        console.error("Length of 'inputColumns' must be equal to the number of columns of 'data'");
                        config.inputColumns = null;
                    }
                }
                else {
                    console.error("'inputColumns' must be an array");
                    config.inputColumns = null;
                }
            }
        }

        private checkCutoffs(cutoffs: SpCutoffs[] | null | undefined) {
            if (cutoffs) {
                if (Array.isArray(cutoffs)) {
                    const allDimensions = Object.keys(this.sampleData[0]);
                    for (let spcIndex = 0; spcIndex < cutoffs.length; spcIndex++) {
                        const spCutoffs = cutoffs[spcIndex];
                        if (typeof spCutoffs.xDim === "undefined") {
                            console.error(`spCutoffs ${spcIndex} has no 'xDim' attribute`);
                            return false;
                        }
                        if (allDimensions.indexOf(spCutoffs.xDim) === -1) {
                            console.error(`spCutoffs ${spcIndex} has unknown 'xDim' attribute: ${spCutoffs.xDim}`);
                            return false;
                        }
                        if (typeof spCutoffs.yDim === "undefined") {
                            console.error(`spCutoffs ${spcIndex} has no 'yDim' attribute`);
                            return false;
                        }
                        if (allDimensions.indexOf(spCutoffs.yDim) === -1) {
                            console.error(`spCutoffs ${spcIndex} has unknown 'yDim' attribute: ${spCutoffs.yDim}`);
                            return false;
                        }
                        if (typeof spCutoffs.xyCutoffs === "undefined") {
                            console.error(`spCutoffs ${spcIndex} has no 'xyCutoffs' attribute`);
                            return false;
                        }
                        if (!SpData.checkXYCutoffs(spCutoffs.xyCutoffs, spcIndex)) {
                            return false;
                        }
                    }
                }
                else {
                    console.error("'cutoffs' must be an array");
                    return false;
                }
            }
            return true;
        }

        private static checkXYCutoffs(xyCutoffs: XYCutoff[], spcIndex: number) {
            if (Array.isArray(xyCutoffs)) {
                for (let i = 0; i < xyCutoffs.length; i++) {
                    const xyCutoff = xyCutoffs[i];
                    if (Array.isArray(xyCutoff)) {
                        if (!SpData.checkXYCutoff(xyCutoff, spcIndex)) {
                            return false
                        }
                    }
                    else {
                        console.error("cutoff with a non array 'xyCutoff' found");
                        return false
                    }
                }
            }
            else {
                console.error(`spCutoffs ${spcIndex} has an invalid 'xyCutoffs' (not an array)`);
                return false;
            }
            return true;
        }

        private static checkXYCutoff(xyCutoff: XYCutoff, spcIndex: number) {
            if (xyCutoff.length === 2) {
                for (let xyi = 0; xyi < xyCutoff.length; xyi++) {
                    const cutoff = xyCutoff[xyi];
                    if (Array.isArray(cutoff)) {
                        if (!SpData.checkCutoff(cutoff, spcIndex, xyi)) {
                            xyCutoff[xyi] = null;
                        }
                    }
                    else if (cutoff) {
                        console.error(`spCutoffs ${spcIndex} has an invalid 'cutoff' (not an array of length 2)`);
                        return false;
                    }
                }
            }
            else {
                console.error(`spCutoffs ${spcIndex} has an invalid 'xyCutoff' (length is not 2)`);
                return false;
            }
            return true;
        }

        private static checkCutoff(cutoff: Cutoff, spcIndex: number, xyi: number) {
            if (cutoff.length !== 2) {
                console.error(`spCutoffs ${spcIndex} has an invalid 'cutoff' (length is not 2)`);
                return false;
            }
            else if (+cutoff[0] === +cutoff[1]) {
                console.error(`spCutoffs ${spcIndex} has an invalid 'cutoff' for ${xyi === 0 ? "X" : "Y"} (${cutoff[0]} === ${+cutoff[1]})`);
                return false;
            }
            return true;
        }

        updateCutRowsAttributes() {
            const thisData = this;

            if (this.cutRows.length !== this.sampleData.length) {
                this.cutRows = new Array(this.sampleData.length);
            }
            const rowFilterList = [...this.rowFilterMap.values()].reduce(
                (accu, xmap) => accu.concat([...xmap.values()]), 
                [] as RowFilter[]
            );
            this.sampleData.forEach(function(row, i) {
                const isKept = rowFilterList.every(function(rowFilter) {
                    return rowFilter.isKeptRow(row);
                });
                thisData.cutRows[i] = isKept;
            });
            this.cutSampleData = null;
        }

        cutData() {
            const thisData = this;
            if (this.cutSampleData === null) {
                this.cutSampleData = this.sampleData.filter((_row, i) => thisData.cutRows[i]);
            }
            return this.cutSampleData;
        }

        changeHlPoint(pointIndex: number | null, scatterPlot: ScatterPlot, fireMouseEvent: boolean) {
            if (this.hlPointIndex !== pointIndex) {
                this.hlPointIndex = pointIndex;
                this.dispatch.call(SpData.HL_POINT_EVENT, undefined, { pointIndex: pointIndex, scatterPlot: scatterPlot });
                if (fireMouseEvent) {
                    this.dispatch.call(SpData.MOUSE_OVER_POINT_EVENT, undefined, { pointIndex: pointIndex, scatterPlot: scatterPlot });
                }
            }
        }

        dispatchRowFilterEvent() {
            this.dispatch.call(SpData.ROW_FILTER_EVENT, undefined, SpData.ROW_FILTER_EVENT);
        }

        sendCutoffEvent(adjusting: boolean) {
            this.dispatch.call(
                SpData.PLOT_EVENT,
                undefined, { 
                    type: SpData.CUTOFF_EVENT,
                    value: { adjusting: adjusting, cutoffs: this.getXYCutoffs() }
                }
            );
        }

        sendClickEvent(pointIndex: number) {
            this.dispatch.call(
                SpData.PLOT_EVENT,
                undefined, { 
                    type: SpData.POINT_CLICK_EVENT,
                    value: { pointIndex: pointIndex }
                }
            );
        }

        sendHlPointEvent(pointIndex: number | null) {
            this.dispatch.call(
                SpData.PLOT_EVENT,
                undefined, { 
                    type: SpData.HL_POINT_EVENT,
                    value: { pointIndex: pointIndex }
                }
            );
        }

        on(
            typenames: string,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            callback: ((_this: object, ..._args: any[]) => void) | null
        ) {
            this.dispatch.on(typenames, callback);
        }

        setCutoffs(spCutoffsList: SpCutoffs[] | null) {
            this.rowFilterMap.clear();
            if (spCutoffsList) {
                if (this.checkCutoffs(spCutoffsList)) {
                    spCutoffsList.forEach(spCutoffs => {
                        this.setXYCutoffs(spCutoffs.xDim, spCutoffs.yDim, spCutoffs.xyCutoffs);
                    });
                    this.dispatchRowFilterEvent();
                }
            }
            else {
                this.dispatchRowFilterEvent();
            }
        }
        
        getRowFilter(xDim: string, yDim: string) {
            let xMap = this.rowFilterMap.get(xDim);
            if (!xMap) {
                xMap = new Map;
                this.rowFilterMap.set(xDim, xMap);
            }

            let rowFilter = xMap.get(yDim);
            if (!rowFilter) {
                rowFilter = new RowFilter(xDim, yDim);
                xMap.set(yDim, rowFilter);
            }
            return rowFilter;
        }

        // eslint-disable-next-line max-lines-per-function
        setXYCutoffs(xDim: string, yDim: string, xyCutoffs: XYCutoff[] | null) {
            if (xyCutoffs) {
                const [xMin, xMax] = d3.extent(this.sampleData, function (row) { return +row[xDim]; })
                if (typeof xMin !== "undefined" && typeof xMax !== "undefined") {
                    xyCutoffs.forEach(xyCutoff => {
                        if (xyCutoff[0]) {
                            if (xyCutoff[0][0] > xyCutoff[0][1]) {
                                const tmp = xyCutoff[0][0];
                                xyCutoff[0][0] = xyCutoff[0][1];
                                xyCutoff[0][1] = tmp;
                            }
                            if (this.columns[xDim].categories === null) {
                                if (xyCutoff[0][0] < xMin || xyCutoff[0][0] > xMax) {
                                    xyCutoff[0][0] = xMin;
                                }
                                if (xyCutoff[0][1] > xMax || xyCutoff[0][1] < xMin) {
                                    xyCutoff[0][1] = xMax;
                                }
                            }
                        }
                        else {
                            xyCutoff[0] = [xMin, xMax];
                        }
                    });
                }
                else {
                    console.error("Wrong domain for ", xDim);
                }

                const [yMin, yMax] = d3.extent(this.sampleData, function (row) { return +row[yDim]; })
                if (typeof yMin !== "undefined" && typeof yMax !== "undefined") {
                    xyCutoffs.forEach(xyCutoff => {
                        if (xyCutoff[1]) {
                            if (xyCutoff[1][0] > xyCutoff[1][1]) {
                                const tmp = xyCutoff[1][0];
                                xyCutoff[1][0] = xyCutoff[1][1];
                                xyCutoff[1][1] = tmp;
                            }
                            if (this.columns[yDim].categories === null) {
                                if (xyCutoff[1][0] < yMin || xyCutoff[1][0] > yMax) {
                                    xyCutoff[1][0] = yMin;
                                }
                                if (xyCutoff[1][1] > yMax || xyCutoff[1][1] < yMin) {
                                    xyCutoff[1][1] = yMax;
                                }
                            }
                        }
                        else {
                            xyCutoff[1] = [yMin, yMax];
                        }
                    });
                }
                else {
                    console.error("Wrong domain for ", yDim);
                }
            }
            this.getRowFilter(xDim, yDim).xyCutoffs = xyCutoffs;
        }

        getXYCutoffs() {
            const rowFilterList = [...this.rowFilterMap.values()].reduce(
                (accu, xmap) => accu.concat([...xmap.values()]), 
                [] as RowFilter[]
            );
            return rowFilterList
                .filter(rowFilter => rowFilter.xyCutoffs !== null)
                .map(rowFilter => {
                    return {
                        xDim: rowFilter.xDim, 
                        yDim: rowFilter.yDim, 
                        xyCutoffs: rowFilter.xyCutoffs
                    } as SpCutoffs;
                });
        }
    }