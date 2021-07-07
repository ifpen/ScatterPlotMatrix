// eslint-disable-next-line no-unused-vars
namespace spm {
    export class SpData {
        static readonly ROW_FILTER_EVENT = "rowFilterEvent";

        static readonly HL_POINT_EVENT = "hlPointEvent";

        static readonly HL_GRAPH_EVENT = "hlGraphEvent";

        dimensions: string[] = [];

        rowLabels: string[] | null | undefined = null;

        sampleData: Row[] = [];

        cutSampleData: Row[] | null = null;

        columns: Record<string, Column> = {}; // Column for each dimension

        jitterXValues: number[] = [];

        jitterYValues: number[] = [];

        cutRows: boolean[] = [];

        highlightedPoint: number | null = null;

        dispatch = d3.dispatch<EventTarget>(SpData.ROW_FILTER_EVENT, SpData.HL_POINT_EVENT, SpData.HL_GRAPH_EVENT);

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

            // Build 'Column' instances and init jitter values
            const allDimensions = d3.keys(this.sampleData[0]);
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
                config.data.columns = d3.keys(config.data[0]);
            }
        }

        private static checkCategorical(config: SpmConfig | MspConfig) {
            if (config.categorical) {
                if (Array.isArray(config.categorical)) {
                    if (config.categorical.length !== config.data.columns.length) {
                        console.log("Length of 'categorical' must be equal to the number of columns of 'data'");
                        config.categorical = null;
                    }
                }
                else {
                    console.log("'categorical' must be an array");
                    config.categorical = null;
                }
            }
        }

        private static checkColumnLabels(config: SpmConfig | MspConfig) {
            if (config.columnLabels) {
                if (Array.isArray(config.columnLabels)) {
                    if (config.columnLabels.length !== config.data.columns.length) {
                        console.log("Length of 'columnLabels' must be equal to the number of columns of 'data'");
                        config.columnLabels = null;
                    }
                }
                else {
                    console.log("'columnLabels' must be an array");
                    config.columnLabels = null;
                }
            }
        }

        private static checkInputColumns(config: SpmConfig | MspConfig) {
            if (config.inputColumns) {
                if (Array.isArray(config.inputColumns)) {
                    if (config.inputColumns.length !== config.data.columns.length) {
                        console.log("Length of 'inputColumns' must be equal to the number of columns of 'data'");
                        config.inputColumns = null;
                    }
                }
                else {
                    console.log("'inputColumns' must be an array");
                    config.inputColumns = null;
                }
            }
        }

        initFromRowFilter(scatterPlotList: ScatterPlot[]) {
            const thisData = this;

            if (this.cutRows.length !== this.sampleData.length) {
                this.cutRows = new Array(this.sampleData.length);
            }
            this.sampleData.forEach(function(row, i) {
                const isKept = scatterPlotList.every(function(scatterPlot) {
                    return scatterPlot.xRowFilter.isKeptRow(row) 
                        && scatterPlot.yRowFilter.isKeptRow(row);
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

        rowFilterChange() {
            this.dispatch.call(SpData.ROW_FILTER_EVENT, undefined, SpData.ROW_FILTER_EVENT);
        }

        getHlPoint() {
            return this.highlightedPoint;
        }

        setHlPoint(hlPoint: number | null) {
            this.highlightedPoint = hlPoint;
            this.dispatch.call(SpData.HL_POINT_EVENT, undefined, SpData.HL_POINT_EVENT);
        }

        on<T extends EventTarget>(
            type: string,
            callback: ((this: T, ...args: any[]) => void) | null
        ) {
            // @ts-ignore
            this.dispatch.on(type, callback);
        }
    }
}