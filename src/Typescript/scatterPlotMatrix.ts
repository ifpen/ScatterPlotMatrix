import * as d3 from "d3";
import { BrushSlider } from "./brushSlider";
import { Column } from "./column";
import { CorrPlot } from "./corrPlot";
import { DiagPlot } from "./diagPlot";
import { DistributionPlot } from "./distributionPlot";
import { PointsPlot } from "./pointsPlot";
import { RegressionPlot } from "./regressionPlot";
import { ScatterPlot } from "./scatterPlot";
import { SpConst, SpmConfig, HlPointEvent, UpdateType, SpCutoffs } from "./spConst";
import { SpData } from "./spData";
import { Style } from "./style";

    export class ScatterPlotMatrix {
        static readonly margin = { t: 95, r: 95, b: 95, l: 95 };
    
        static readonly zAxisClass = "ZAxis";
    
        static readonly PLOT_EVENT = SpData.PLOT_EVENT;
    
        static readonly ZAXIS_EVENT = "zAxisChange";
    
        static readonly CUTOFF_EVENT = SpData.CUTOFF_EVENT;
    
        static readonly HL_POINT_EVENT = SpData.HL_POINT_EVENT;

        static readonly POINT_CLICK_EVENT = SpData.POINT_CLICK_EVENT;
    
        static readonly MAX_VISIBLE_DIMS = 16;

        static readonly DEFAULT_SLIDERS_POSITION = {
            dimCount: 8,
            xStartingDimIndex: 0,
            yStartingDimIndex: 0
        }
    
        bindto: string;
    
        spData: SpData;
    
        zColumn: Column | null = null;
        
        size = 900;
    
        mouseMode = SpConst.tooltipMouse.key;
    
        rotateTitle: boolean = false;
    
        distribType = 
            // DistributionPlot.DENS_REP;
            // DistributionPlot.DENS_REP |
            DistributionPlot.HISTO_REP;
    
        regressionType = 
            0;
            // RegressionPlot.LOESS_REP;
            // RegressionPlot.LOESS_REP |
            // RegressionPlot.LINEAR_REP;
    
        corrPlotType = 
            // CorrPlot.EMPTY;
            // CorrPlot.TEXT;
            // CorrPlot.ABS_TEXT_REP;
            CorrPlot.CIRCLES_REP;
    
        continuousCsId: string = SpConst.CONTINUOUS_CS_IDS[0];
    
        categoricalCsId: string = SpConst.CATEGORIAL_CS_IDS[0];
    
        corrPlotCsId: string = SpConst.CONTINUOUS_CS_IDS[0];
    
        scatterPlotList: ScatterPlot[] = [];
        
        diagPlotList: DiagPlot[] = [];
        
        corrPlotList: CorrPlot[] = [];
    
        xBrushSlider : BrushSlider;
    
        yBrushSlider : BrushSlider;
    
        brushSlidersLinked = true;
    
        defaultVisibleDimCount: number = 0;
    
        visibleDimCount: number = 0;
    
        xStartingDimIndex: number = 0;
    
        yStartingDimIndex: number = 0;

        style: Style;

        useControlWidgets = false;

        constructor(id: string, width: number, height: number) {
            this.bindto = "#" + id;
            this.style = new Style(this.bindto);
            this.setSize(width, height);
        }
    
        public resize(width: number, height: number) {
            this.setSize(width, height);
    
            d3.select(this.bindto + " .MultiPlot svg")
                .attr("width", this.getSize() + ScatterPlotMatrix.margin.l + ScatterPlotMatrix.margin.r)
                .attr("height", this.getSize() + ScatterPlotMatrix.margin.b + ScatterPlotMatrix.margin.t);
    
            this.removePlots();
            this.updatePlots(ScatterPlot.INIT);
            this.xBrushSlider.update();
            this.yBrushSlider.update();
        }
    
        private setSize(width: number, height: number) {
            const wSize = width - (ScatterPlotMatrix.margin.l + ScatterPlotMatrix.margin.r);
            const hSize = height - (ScatterPlotMatrix.margin.t + ScatterPlotMatrix.margin.b);
            this.size = Math.max(200, Math.min(wSize, hSize));
        }
    
        public getSize() {
            // Try to take into account the height of 'controlWidgets'
            if (this.useControlWidgets) {
                const controlDivNode = d3.select<HTMLElement, unknown>(this.bindto + " .controlDiv").node();
                if (controlDivNode !== null) {
                    const controlDivHeight = controlDivNode.getBoundingClientRect().height;
                    if (this.size > controlDivHeight) {
                        return this.size - controlDivHeight;
                    }
                }
            }
            return this.size;
        }

        private removePlots() {
            this.scatterPlotList.forEach(plot => {
                plot.removePlot();
            });
            d3.selectAll(this.bindto + " .diagPlot").remove();
            d3.selectAll(this.bindto + " .corrPlot").remove();
        }
    
        public id() {
            return this.bindto.substring(1);
        }

        private initSlidersPosition(config: SpmConfig) {
            if (config.slidersPosition) {
                if (typeof config.slidersPosition.dimCount !== "number" 
                    || config.slidersPosition.dimCount > ScatterPlotMatrix.MAX_VISIBLE_DIMS
                ) {
                    this.defaultVisibleDimCount = ScatterPlotMatrix.DEFAULT_SLIDERS_POSITION.dimCount;
                }
                else {
                    this.defaultVisibleDimCount = config.slidersPosition.dimCount;
                }
                if (typeof config.slidersPosition.xStartingDimIndex === "number") {
                    this.xStartingDimIndex = config.slidersPosition.xStartingDimIndex;
                }
                else {
                    this.xStartingDimIndex = ScatterPlotMatrix.DEFAULT_SLIDERS_POSITION.xStartingDimIndex;
                }
                if (typeof config.slidersPosition.yStartingDimIndex === "number") {
                    this.yStartingDimIndex = config.slidersPosition.yStartingDimIndex;
                }
                else {
                    this.yStartingDimIndex = ScatterPlotMatrix.DEFAULT_SLIDERS_POSITION.yStartingDimIndex;
                }
            }
            else {
                this.defaultVisibleDimCount = ScatterPlotMatrix.DEFAULT_SLIDERS_POSITION.dimCount;
                this.xStartingDimIndex = ScatterPlotMatrix.DEFAULT_SLIDERS_POSITION.xStartingDimIndex;
                this.yStartingDimIndex = ScatterPlotMatrix.DEFAULT_SLIDERS_POSITION.yStartingDimIndex;
            }

            if (this.spData.dimensions.length < this.defaultVisibleDimCount) {
                this.visibleDimCount = this.spData.dimensions.length;
            }
            else {
                this.visibleDimCount = this.defaultVisibleDimCount;
            }
            
            if (this.xStartingDimIndex > this.spData.dimensions.length - this.visibleDimCount) {
                this.xStartingDimIndex = this.spData.dimensions.length - this.visibleDimCount;
            }
            
            if (this.yStartingDimIndex > this.spData.dimensions.length - this.visibleDimCount) {
                this.yStartingDimIndex = this.spData.dimensions.length - this.visibleDimCount;
            }
            
            this.brushSlidersLinked = this.xStartingDimIndex === this.yStartingDimIndex;
        }
    
        public generate(config: SpmConfig) {
            if (d3.select(this.bindto).empty()) {
                throw new Error("'bindto' dom element not found:" + this.bindto);
            }
            this.zColumn = null;
            this.style.initWith(config.cssRules, config.plotProperties);
            this.initData(config);
            this.initSlidersPosition(config);
            this.initTilePlots();
            this.setZAxis(config.zAxisDim, true);
            
            this.useControlWidgets = config.controlWidgets ? config.controlWidgets : false;
    
            this.buildMainDomElements();
    
            this.appendPlotSvg();
    
            this.spData.on(SpData.HL_GRAPH_EVENT, ScatterPlotMatrix.prototype.hlGraph.bind(this));
            this.spData.on(SpData.MOUSE_OVER_POINT_EVENT, ScatterPlotMatrix.prototype.mouseOverEvent.bind(this));
            
            this.updatePlots(ScatterPlot.INIT);
            this.xBrushSlider.update();
            this.yBrushSlider.update();

            return this;
        }
    
        private hlGraph(targetPlot: ScatterPlot | CorrPlot | null) {
            this.scatterPlotList.forEach(plot => {
                plot.hlGraph(false);
            });
            this.diagPlotList.forEach(plot => {
                plot.hlGraph(false);
            });
            this.corrPlotList.forEach(plot => {
                plot.hlGraph(false);
            });
    
            if (targetPlot !== null) {
                const thisMPlot = this;
    
                const targetPlotXDimIndex = thisMPlot.xStartingDimIndex + targetPlot.col;
                const targetPlotYDimIndex = thisMPlot.yStartingDimIndex + targetPlot.row;
                [
                    [targetPlotXDimIndex, targetPlotXDimIndex], 
                    [targetPlotXDimIndex, targetPlotYDimIndex], 
                    [targetPlotYDimIndex, targetPlotYDimIndex], 
                    [targetPlotYDimIndex, targetPlotXDimIndex]
                ].forEach(function(plotCoord) {
                    thisMPlot.scatterPlotList.forEach(plot => {
                        if (thisMPlot.xStartingDimIndex + plot.col === plotCoord[0] 
                            && thisMPlot.yStartingDimIndex + plot.row === plotCoord[1]) {
                            plot.hlGraph(true);
                        }
                    });
                    thisMPlot.diagPlotList.forEach(plot => {
                        if (thisMPlot.xStartingDimIndex + plot.col === plotCoord[0] 
                            && thisMPlot.yStartingDimIndex + plot.row === plotCoord[1]) {
                            plot.hlGraph(true);
                        }
                    });
                    thisMPlot.corrPlotList.forEach(plot => {
                        if (thisMPlot.xStartingDimIndex + plot.col === plotCoord[0] 
                            && thisMPlot.yStartingDimIndex + plot.row === plotCoord[1]) {
                            plot.hlGraph(true);
                        }
                    });
                });
            }
        }

        private mouseOverEvent(hlEvent: HlPointEvent) {
            if (hlEvent.pointIndex === null) {
                new PointsPlot(hlEvent.scatterPlot).mouseout();
            }
            else {
                new PointsPlot(hlEvent.scatterPlot).mouseover(this.spData.sampleData[hlEvent.pointIndex], hlEvent.pointIndex, this.scatterPlotList);
            }
        }
    
        on<T extends EventTarget>(
            type: string,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            callback: (_this: T, ..._args: any[]) => void
        ) {
            this.spData.dispatch.on(type, callback);
        }
    
        // eslint-disable-next-line max-lines-per-function
        initData(config: SpmConfig) {
            if (!config.continuousCS) {
                this.continuousCsId = SpConst.CONTINUOUS_CS_IDS[0];
            }
            else if (SpConst.CONTINUOUS_CS_IDS.includes(config.continuousCS)) {
                this.continuousCsId = config.continuousCS;
            }
            else {
                console.error("Unknown continuous color scale: " + config.continuousCS);
            }
    
            if (!config.categoricalCS) {
                this.categoricalCsId = SpConst.CATEGORIAL_CS_IDS[0];
            }
            else if (SpConst.CATEGORIAL_CS_IDS.includes(config.categoricalCS)) {
                this.categoricalCsId = config.categoricalCS;
            }
            else {
                console.error("Unknown categorical color scale: " + config.categoricalCS);
            }
    
            if (!config.mouseMode) {
                this.mouseMode = SpConst.mouseModeList[0].key;
            }
            else if (SpConst.mouseModeList.findIndex(mode => mode.key === config.mouseMode) === -1) {
                console.error("Invalid mouse mode: " + config.mouseMode);
            }
            else {
                this.mouseMode = config.mouseMode;
            }
    
            if (!config.distribType) {
                this.distribType = 2;
            }
            else if ([0, 1, 2, 3].includes(config.distribType)) {
                this.distribType = config.distribType;
            }
            else {
                console.error("Unknown distribType: " + config.distribType);
            }
            
            if (!config.regressionType) {
                this.regressionType = 0;
            }
            else if ([0, 1, 2, 3].includes(config.regressionType)) {
                this.regressionType = config.regressionType;
            }
            else {
                console.error("Unknown regressionType: " + config.regressionType);
            }

            if (!config.corrPlotType) {
                this.corrPlotType = CorrPlot.CIRCLES_REP;
            }
            else if ([CorrPlot.EMPTY_REP, CorrPlot.CIRCLES_REP, CorrPlot.TEXT_REP, CorrPlot.ABS_TEXT_REP].includes(config.corrPlotType)) {
                this.corrPlotType = config.corrPlotType;
            }
            else {
                console.error("Unknown correlation plot type: " + config.corrPlotType);
            }
    
            if (this.corrPlotType === CorrPlot.TEXT_REP) {
                this.corrPlotCsId = SpConst.CONTINUOUS_CS_IDS[21]; // RdBu
            }
            else if (this.corrPlotType === CorrPlot.ABS_TEXT_REP) {
                this.corrPlotCsId = SpConst.CONTINUOUS_CS_IDS[8]; // Blues
            }
            if (config.corrPlotCS) {
                if (SpConst.CONTINUOUS_CS_IDS.includes(config.corrPlotCS)) {
                    this.corrPlotCsId = config.corrPlotCS;
                }
                else {
                    console.error("Unknown correlation color scale: " + config.corrPlotCS);
                }
            }
    
            this.rotateTitle = config.rotateTitle ? config.rotateTitle : false;
    
            this.spData = new SpData(config);
            this.spData.updateCutRowsAttributes();
            this.spData.on(SpData.ROW_FILTER_EVENT, ScatterPlotMatrix.prototype.rowFilterChange.bind(this));
        }
    
        private adjustVisibleDimensions() {
            if (this.spData.dimensions.length < this.defaultVisibleDimCount) {
                this.visibleDimCount = this.spData.dimensions.length;
            }
            else {
                this.visibleDimCount = this.defaultVisibleDimCount;
            }
            this.xStartingDimIndex = 0;
            this.yStartingDimIndex = 0;
        }
    
        private initTilePlots() {
            this.scatterPlotList.splice(0, this.scatterPlotList.length);
            this.diagPlotList.splice(0, this.diagPlotList.length);
            this.corrPlotList.splice(0, this.corrPlotList.length);
    
            for (let j = 0; j < this.visibleDimCount; j++) {
                for (let i = 0; i < this.visibleDimCount; i++) {
                    const xVisibleDimIndex = this.xStartingDimIndex + i;
                    const yVisibleDimIndex = this.yStartingDimIndex + j;
                    if (xVisibleDimIndex < yVisibleDimIndex) {
                        this.pushNewSP(i, j);
                    }
                    if (xVisibleDimIndex === yVisibleDimIndex) {
                        this.pushNewDP(i, j);
                    }
                    if (xVisibleDimIndex > yVisibleDimIndex) {
                        this.pushNewCP(i, j);
                    }
                }
            }
        }
    
        private rowFilterChange() {
            this.spData.updateCutRowsAttributes();
    
            this.scatterPlotList.forEach(plot => {
                const plotSelection = plot.plotSelection();
                plot.drawRegressionPlots(ScatterPlot.DOMAIN, plotSelection);
                plot.drawDistribPlots(ScatterPlot.DOMAIN, plotSelection);
                plot.drawVerViolinPlots(ScatterPlot.DOMAIN, plotSelection);
                plot.drawHorViolinPlots(ScatterPlot.DOMAIN, plotSelection);
    
                if (plotSelection.size() !== 0) {
                    plot.drawCanvas(false);
                }
            });
            this.diagPlotList.forEach(plot => {
                const plotSelection = plot.plotSelection();
                plot.drawDistribPlots(DiagPlot.DOMAIN, plotSelection);
                plot.updateYScaleDomain();
                plot.drawYAxis(DiagPlot.DOMAIN, plotSelection);
            });
            this.corrPlotList.forEach(plot => {
                plot.draw(ScatterPlot.DOMAIN);
            });
        }
        
        private pushNewSP(i: number, j: number) {
            const scatterPlot = new ScatterPlot(this.spData, { 
                bindto: this.bindto,
                index: i + this.visibleDimCount * j,
                row: j, 
                col: i, 
                regressionType: this.regressionType,
                mouseMode: this.mouseMode,
                continuousCsId: this.continuousCsId,
                categoricalCsId: this.categoricalCsId,
                distribVisibility: false,
                distribType: this.distribType,
                corrPlotType: this.corrPlotType,
                corrPlotCsId: this.corrPlotCsId,
                axisVisibility: { 
                    xTitle: false,
                    xValues: j === this.visibleDimCount - 1,
                    yTitle: false,
                    yValues: i === 0
                },
                style: this.style
            })
            scatterPlot.setXColumn(this.spData.columns[this.spData.dimensions[this.xStartingDimIndex + i]]);
            scatterPlot.setYColumn(this.spData.columns[this.spData.dimensions[this.yStartingDimIndex + j]]);
            scatterPlot.setZColumn(this.getZColumn());
            this.scatterPlotList.push(scatterPlot);
        }
    
        private pushNewDP(i: number, j: number) {
            const diagPlot = new DiagPlot(this.spData, { 
                bindto: this.bindto,
                index: i + this.visibleDimCount * j,
                row: j, 
                col: i, 
                regressionType: this.regressionType,
                mouseMode: this.mouseMode,
                continuousCsId: this.continuousCsId,
                categoricalCsId: this.categoricalCsId,
                distribVisibility: false,
                distribType: this.distribType,
                corrPlotType: this.corrPlotType,
                corrPlotCsId: this.corrPlotCsId,
                axisVisibility: { 
                    xTitle: false,
                    xValues: j === this.visibleDimCount - 1,
                    yTitle: false,
                    yValues: i === 0
                },
                style: this.style
            });
            diagPlot.setXColumn(this.spData.columns[this.spData.dimensions[this.xStartingDimIndex + i]]);
            diagPlot.setZColumn(this.getZColumn());
            this.diagPlotList.push(diagPlot);
        }
    
        private pushNewCP(i: number, j: number) {
            const corrPlot = new CorrPlot(this.spData, { 
                bindto: this.bindto,
                index: i + this.visibleDimCount * j,
                row: j, 
                col: i, 
                regressionType: this.regressionType,
                mouseMode: this.mouseMode,
                continuousCsId: this.continuousCsId,
                categoricalCsId: this.categoricalCsId,
                distribVisibility: false,
                distribType: this.distribType,
                corrPlotType: this.corrPlotType,
                corrPlotCsId: this.corrPlotCsId,
                axisVisibility: { 
                    xTitle: true,
                    xValues: true,
                    yTitle: true,
                    yValues: true
                },
                style: this.style
            })
            corrPlot.setXColumn(this.spData.columns[this.spData.dimensions[this.xStartingDimIndex + i]]);
            corrPlot.setYColumn(this.spData.columns[this.spData.dimensions[this.yStartingDimIndex + j]]);
            corrPlot.setZColumn(this.getZColumn());
            this.corrPlotList.push(corrPlot);
        }
    
        private getZColumn() {
            if (this.zColumn) {
                return this.zColumn;
            }
            return null;
        }
    
        // eslint-disable-next-line max-lines-per-function
        private buildMainDomElements() {
            d3.select(this.bindto + " .mspDiv").remove();
            const mspDiv = d3.select(this.bindto).append("div")
                .attr("class", "mspDiv")
                .classed("withWidgets", this.useControlWidgets)
                .classed("withoutWidgets", !this.useControlWidgets);
    
            const controlDiv = mspDiv.append("div").attr("class", "controlDiv");
    
            const optionalPlotsDiv = controlDiv.append("div")
                .attr("class", "optionalPlotsDiv");
            optionalPlotsDiv.append("div")
                .attr("class", "distribRepDiv")
                .html("Distribution Representation: <span class=\"distribRepSelect\"></span>");
            optionalPlotsDiv.append("div")
                .attr("class", "linearRegrDiv")
                .html(`<input type="checkbox" id="${this.id()}_linearRegr" name="linearRegr"> <label for="${this.id()}_linearRegr">Linear Regression</label>`);
            optionalPlotsDiv.append("div")
                .attr("class", "loessDiv")
                .html(`<input type="checkbox" id="${this.id()}_loess" name="loess"> <label for="${this.id()}_loess">Local Polynomial Regression</label>`);
    
            const csDiv = controlDiv.append("div")
                .attr("class", "csDiv");
            csDiv.append("div")
                .attr("class", "zAxisUsedDiv")
                .html(`<input type="checkbox" id="${this.id()}_zAxisUsed" name="zAxisUsed" checked> <label for="${this.id()}_zAxisUsed">Use Z Axis</label> <span class="ParamSelect ZAxis"></span>`);

            csDiv.append("div")
                .attr("class", "contCsDiv")
                .html("Continuous Color Scale: <span class=\"contCsSelect\"></span>");
            csDiv.append("div")
                .html("Categorical Color Scale: <span class=\"catCsSelect\"></span>");
    
            const corrDiv = controlDiv.append("div")
                .attr("class", "corrDiv");
            corrDiv.append("div")
                .attr("class", "corrTypeDiv")
                .html("Correlation Plot Type: <span class=\"corrTypeSelect\"></span>");
            corrDiv.append("div")
                .attr("class", "corrCsDiv")
                .html("Correlation Color Scale: <span class=\"corrCsSelect\"></span>");
            corrDiv.append("div")
                .attr("class", "mouseModeDiv")
                .html("Mouse mode: <span class=\"mouseModeSelect\"></span>");
    
            mspDiv.append("div").attr("class", "MultiPlot");

            this.appendDistribRepSelect();
            this.appendContCsSelect();
            this.appendCatCsSelect();
            this.appendCorrTypeSelect();
            this.appendCorrCsSelect();
            this.appendZAxisSelector();
            this.initZAxisUsedCB();
            this.appendMouseModeSelect();
            this.initRegressionCB();
        }
    
        private appendPlotSvg() {
            const mspSvg = d3.select(this.bindto + " .MultiPlot")
                .append("svg")
                .attr("width", this.getSize() + ScatterPlotMatrix.margin.l + ScatterPlotMatrix.margin.r)
                .attr("height", this.getSize() + ScatterPlotMatrix.margin.b + ScatterPlotMatrix.margin.t);
            mspSvg.append("g")
                .attr("transform", `translate(${ScatterPlotMatrix.margin.l}, ${ScatterPlotMatrix.margin.t})`)
                .attr("class", "mspGroup");
    
            this.appendSvgDefs();
            this.appendBrushSliders();
        }
    
        private appendSvgDefs() {
            const svg = d3.select(this.bindto + " svg");
            const defs = svg.append("defs");
    
            defs.append("clipPath")
                .attr("id", `${this.id()}-tile-clip`)
                .append("rect");
        }
    
        private appendBrushSliders() {
            this.xBrushSlider = new BrushSlider(this, true);
            this.yBrushSlider = new BrushSlider(this, false);
        }
    
        updateVisibleDimensions(begin: number | undefined, end: number | undefined, xOriented: boolean) {
            if (begin !== undefined && end !== undefined && begin >= 0 && end >= 0) {
                if (xOriented || this.brushSlidersLinked) {
                    this.xStartingDimIndex = begin;
                }
                if (!xOriented || this.brushSlidersLinked) {
                    this.yStartingDimIndex = begin;
                }
                this.visibleDimCount = end - begin + 1;
                this.defaultVisibleDimCount = this.visibleDimCount;
                this.tilesNumberChanged();
            }
        }

        tilesNumberChanged() {
            this.removePlots();
            this.initTilePlots();
            this.updatePlots(ScatterPlot.INIT);
        }
    
        // eslint-disable-next-line max-lines-per-function
        updatePlots(updateType: UpdateType) {
            const thisMPlot = this;
    
            const mspGroup = d3.select(this.bindto + " .MultiPlot .mspGroup");
    
            const tileWidth = (this.getSize() / thisMPlot.visibleDimCount) 
                /*- ScatterPlot.margin.l - ScatterPlot.margin.r*/;
            const tileHeight = (this.getSize() / thisMPlot.visibleDimCount) 
                /*- ScatterPlot.margin.t - ScatterPlot.margin.b*/;
    
            if (updateType & (ScatterPlot.INIT | ScatterPlot.RANGE)) {
                this.scatterPlotList.forEach(plot => {
                    plot.height = tileHeight;
                    plot.width = tileWidth;
                });
                this.diagPlotList.forEach(plot => {
                    plot.height = tileHeight;
                    plot.width = tileWidth;
                });
                this.corrPlotList.forEach(plot => {
                    plot.height = tileHeight;
                    plot.width = tileWidth;
                });
            
                d3.select(`${this.bindto}-tile-clip > rect`)
                    .attr("x", 0)
                    .attr("y", ScatterPlot.padding.t)
                    .attr("width", tileWidth - ScatterPlot.padding.r)
                    .attr("height", tileHeight - ScatterPlot.padding.t);
            }
    
            if (updateType & ScatterPlot.INIT) {
                this.initColHeaders();
    
                // corrPlot
                mspGroup.selectAll(".corrPlot")
                    .data(this.corrPlotList)
                    .enter().append("g")
                    .attr("class", "corrPlot")
                    .attr("transform", function (plot) {
                        return `translate(${thisMPlot.xSubPlot(plot)}, ${thisMPlot.ySubPlot(plot)})`;
                    });
    
                // diagPlot
                const diagPlot = mspGroup.selectAll(".diagPlot")
                    .data(this.diagPlotList)
                    .enter().append("g")
                    .attr("class", "diagPlot")
                    .attr("transform", function (plot) {
                        return `translate(${thisMPlot.xSubPlot(plot)}, ${thisMPlot.ySubPlot(plot)})`;
                    });
                diagPlot.append("g")
                    .attr("class", "axesGroup")
                diagPlot.append("g")
                    .attr("class", "spArea")
                    .attr("clip-path", `url(${this.bindto}-tile-clip)`);
                diagPlot.append("g")
                    .attr("class", "distribGroup");
    
                // scatterPlot
                const scatterPlot = mspGroup.selectAll(".scatterPlot")
                    .data(this.scatterPlotList)
                    .enter().append("g")
                    .attr("class", "scatterPlot")
                    .attr("transform", function (plot) {
                        return `translate(${thisMPlot.xSubPlot(plot)}, ${thisMPlot.ySubPlot(plot)})`;
                    });
                scatterPlot.append("g")
                    .attr("class", "axesGroup")
                scatterPlot.append("g")
                    .attr("class", "spArea")
                    .attr("clip-path", `url(${this.bindto}-tile-clip)`);
                scatterPlot.append("g")
                    .attr("class", "distribGroup");
            }
            
            mspGroup.selectAll<SVGGElement, ScatterPlot>(".scatterPlot").each(function(plot) {
                plot.draw(updateType);
            });
    
            mspGroup.selectAll<SVGGElement, DiagPlot>(".diagPlot").each(function(plot) {
                plot.draw(updateType);
            });
    
            mspGroup.selectAll<SVGGElement, CorrPlot>(".corrPlot").each(function(plot) {
                plot.draw(updateType);
            });
    
            mspGroup.selectAll(".cslGroup").style("display", "none");

            if (updateType & ScatterPlot.INIT) {
                this.fixBrush();
                this.style.applyCssRules();
            }
        }
    
        private initColHeaders() {
            this.initTopHeaders();
            this.initRightHeaders();
            this.initBottomHeaders();
            this.initLeftHeaders();
        }

        private initTopHeaders() {
            const thisMPlot = this;
            const mspGroup = d3.select(this.bindto + " .MultiPlot .mspGroup");
            const tileWidth = (this.getSize() / thisMPlot.visibleDimCount);
    
            mspGroup.selectAll<SVGTextElement, number>(".topHeader")
                .data(d3.range(this.visibleDimCount))
                .join(
                    enter => enter.append("text")
                        .attr("class", "topHeader Header")
                        .on("click", ScatterPlotMatrix.prototype.clickColTitle.bind(thisMPlot)),
                    update => update,
                    exit => exit.remove()
                )
                .classed("input", function(colIndex) { return thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]].isInput(); })
                .classed("output", function(colIndex) { return thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]].isOutput(); })
                .classed("zAxis", function(colIndex) { return thisMPlot.zColumn === thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]]; })
                .attr("transform", function (colIndex) {
                    if (thisMPlot.rotateTitle) {
                        return `translate(${tileWidth * (colIndex + 0.3)}, -10)rotate(-10)`;
                    }
                    else {
                        return `translate(${tileWidth * (colIndex + 0.5)}, -10)`;
                    }
                })
                .each(function(colIndex) {
                    ScatterPlot.tspanColumnTitleBT(d3.select(this), thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]]);
                })
                .attr("text-anchor", thisMPlot.rotateTitle ? null : "middle");
        }

        private initRightHeaders() {
            const thisMPlot = this;
            const mspGroup = d3.select(this.bindto + " .MultiPlot .mspGroup");
            const tileHeight = (this.getSize() / thisMPlot.visibleDimCount);
    
            mspGroup.selectAll<SVGTextElement, number>(".rightHeader")
                .data(d3.range(this.visibleDimCount))
                .join(
                    enter => enter.append("text")
                        .attr("class", "rightHeader Header")
                        .on("click", ScatterPlotMatrix.prototype.clickRowTitle.bind(thisMPlot)),
                    update => update,
                    exit => exit.remove()
                )
                .classed("input", function(rowIndex) { return thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.yStartingDimIndex + rowIndex]].isInput(); })
                .classed("output", function(rowIndex) { return thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.yStartingDimIndex + rowIndex]].isOutput(); })
                .classed("zAxis", function(colIndex) { return thisMPlot.zColumn === thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]]; })
                .attr("transform", function (rowIndex) {
                    if (thisMPlot.rotateTitle) {
                        return `translate(${thisMPlot.getSize() + 10}, ${tileHeight * (rowIndex + 0.3)})rotate(80)`;
                    }
                    else {
                        return `translate(${thisMPlot.getSize() + 10}, ${tileHeight * (rowIndex + 0.5)})rotate(90)`;
                    }
                })
                .each(function(rowIndex) {
                    ScatterPlot.tspanColumnTitleBT(d3.select(this), thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.yStartingDimIndex + rowIndex]]);
                })
                .attr("text-anchor", thisMPlot.rotateTitle ? null : "middle");
        }

        private initBottomHeaders() {
            const thisMPlot = this;
            const mspGroup = d3.select(this.bindto + " .MultiPlot .mspGroup");
            const tileWidth = (this.getSize() / thisMPlot.visibleDimCount);
    
            mspGroup.selectAll<SVGTextElement, number>(".bottomHeader")
                .data(d3.range(this.visibleDimCount))
                .join(
                    enter => enter.append("text")
                        .attr("class", "bottomHeader Header")
                        .on("click", ScatterPlotMatrix.prototype.clickColTitle.bind(thisMPlot)),
                    update => update,
                    exit => exit.remove()
                )
                .classed("input", function(colIndex) { return thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]].isInput(); })
                .classed("output", function(colIndex) { return thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]].isOutput(); })
                .classed("zAxis", function(colIndex) { return thisMPlot.zColumn === thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]]; })
                .attr("transform", function (colIndex) {
                    if (thisMPlot.rotateTitle) {
                        return `translate(${tileWidth * (colIndex + 0.3)}, ${thisMPlot.getSize() + 55})rotate(-10)`;
                    }
                    else {
                        return `translate(${tileWidth * (colIndex + 0.5)}, ${thisMPlot.getSize() + 45})`;
                    }
                })
                .each(function(colIndex) {
                    ScatterPlot.tspanColumnTitleTB(d3.select(this), thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]]);
                })
                .attr("text-anchor", thisMPlot.rotateTitle ? null : "middle");
        }

        private initLeftHeaders() {
            const thisMPlot = this;
            const mspGroup = d3.select(this.bindto + " .MultiPlot .mspGroup");
            const tileHeight = (this.getSize() / thisMPlot.visibleDimCount);
    
            mspGroup.selectAll<SVGTextElement, number>(".leftHeader")
                .data(d3.range(this.visibleDimCount))
                .join(
                    enter => enter.append("text")
                        .attr("class", "leftHeader Header")
                        .on("click", ScatterPlotMatrix.prototype.clickRowTitle.bind(thisMPlot)),
                    update => update,
                    exit => exit.remove()
                )
                .classed("input", function(rowIndex) { return thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.yStartingDimIndex + rowIndex]].isInput(); })
                .classed("output", function(rowIndex) { return thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.yStartingDimIndex + rowIndex]].isOutput(); })
                .classed("zAxis", function(colIndex) { return thisMPlot.zColumn === thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]]; })
                .attr("transform", function (rowIndex) {
                    if (thisMPlot.rotateTitle) {
                        return `translate(-55, ${tileHeight * (rowIndex + 0.8)})rotate(260)`;
                    }
                    else {
                        return `translate(-45, ${tileHeight * (rowIndex + 0.5)})rotate(270)`;
                    }
                })
                .each(function(rowIndex) {
                    ScatterPlot.tspanColumnTitleBT(d3.select(this), thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.yStartingDimIndex + rowIndex]]);
                })
                .attr("text-anchor", thisMPlot.rotateTitle ? null : "middle");
        }

        private clickColTitle(_event: MouseEvent, colIndex: number) {
            const dim = this.spData.dimensions[this.xStartingDimIndex + colIndex];
            if (this.zColumn !== null && this.zColumn.dim === dim) {
                this.setZAxis(null);
            }
            else {
                this.setZAxis(dim);
            }
            this.updateZAxisHeaders();
        }
    
        private clickRowTitle(_event: MouseEvent, rowIndex: number) {
            const dim = this.spData.dimensions[this.yStartingDimIndex + rowIndex];
            if (this.zColumn !== null && this.zColumn.dim === dim) {
                this.setZAxis(null);
            }
            else {
                this.setZAxis(dim);
            }
            this.updateZAxisHeaders();
        }
    
        private updateZAxisHeaders() {
            const thisMPlot = this;
            const mspGroup = d3.select(this.bindto + " .MultiPlot .mspGroup");
            mspGroup.selectAll<SVGTextElement, number>(".Header")
                .classed("zAxis", function(colIndex) { return thisMPlot.zColumn === thisMPlot.spData.columns[thisMPlot.spData.dimensions[thisMPlot.xStartingDimIndex + colIndex]]; })
        }
    
        private xSubPlot(plot: ScatterPlot | DiagPlot | CorrPlot) {
            const tileWidth = (this.getSize() / this.visibleDimCount) 
                /*- ScatterPlot.margin.l - ScatterPlot.margin.r*/;
            return plot.col * tileWidth/* + ScatterPlot.margin.l*/;
        }
    
        private ySubPlot(plot: ScatterPlot | DiagPlot | CorrPlot) {
            const tileHeight = (this.getSize() / this.visibleDimCount) 
                /*- ScatterPlot.margin.t - ScatterPlot.margin.b*/;
            return plot.row * tileHeight/* + ScatterPlot.margin.t*/;
        }
    
        //***********************************
        //********** About "ZAxis" **********
        //***********************************
    
        private appendZAxisSelector() {
            const thisMPlot = this;
    
            d3.selectAll(this.bindto + " .ParamSelect").data([ScatterPlotMatrix.zAxisClass]).
                append("select")
                .on("change", function () {
                    thisMPlot.updateZAxisFromGui();
                })
                .selectAll("option")
                .data(this.spData.dimensions)
                .enter().append("option")
                .text(function (d) { return d; })
                .attr("value", function (d) { return d; });

            if (this.zColumn !== null) {
                const paramIndex = this.spData.dimensions.indexOf(this.zColumn.dim);
                d3.select<HTMLSelectElement, string>(this.bindto + " .ParamSelect > select")
                    .property("selectedIndex", paramIndex);
            }
        }
    
        private initZAxisUsedCB() {
            d3.select(`#${this.id()}_zAxisUsed`)
                .property("checked", this.zColumn !== null)
                .on("change", ScatterPlotMatrix.prototype.updateZAxisFromGui.bind(this));
        }
    
        private updateZAxisFromGui() {
            if (d3.select(`#${this.id()}_zAxisUsed`).property("checked")) {
                const zAxisSelectNode = d3.select<HTMLSelectElement, unknown>(this.bindto + " .ParamSelect.ZAxis>select").node();
                if (zAxisSelectNode) {
                    this.setZAxis(this.spData.dimensions[zAxisSelectNode.selectedIndex]);
                }
            }
            else {
                this.setZAxis(null);
            }
        }
    
        //******************************************************
        //********** "Tooltip/Filter/Zoom" select box **********
        //******************************************************
    
        private appendMouseModeSelect() {
            const thisMPlot = this;
            d3.select(this.bindto + " .mouseModeSelect").append("select")
                .on("change", ScatterPlotMatrix.prototype.mouseModeChange.bind(thisMPlot))
                .selectAll("option")
                .data(SpConst.mouseModeList)
                .enter().append("option")
                .text(function (d) { return d.label; })
                .attr("value", function (d) { return d.key; });

            const modeIndex = SpConst.mouseModeList.findIndex(mode => mode.key === this.mouseMode);
            d3.select<HTMLSelectElement, string>(this.bindto + " .mouseModeSelect > select")
                .property("selectedIndex", modeIndex);
        }
    
        private mouseModeChange() {
            const mouseModeSelect = d3.select<HTMLSelectElement, string>(this.bindto + " .mouseModeSelect > select").node() ;
            if (mouseModeSelect) {
                this.changeMouseMode(mouseModeSelect.options[mouseModeSelect.selectedIndex].value);
            }
        }
    
        changeMouseMode(mouseMode: string) {
            const modeIndex = SpConst.mouseModeList.findIndex(mode => mode.key === mouseMode);
            if (modeIndex === -1) {
                console.error("Invalid mouse mode: " + mouseMode);
                return;
            }
            this.mouseMode = mouseMode;
            this.scatterPlotList.forEach(plot => {
                plot.changeMouseMode(mouseMode);
            });
            this.diagPlotList.forEach(plot => {
                plot.changeMouseMode(mouseMode);
            });
    
            d3.select<HTMLSelectElement, string>(this.bindto + " .mouseModeSelect > select")
                .property("selectedIndex", modeIndex);
    
            this.fixBrush();
        }
    
        private fixBrush() {
            this.scatterPlotList.forEach(plot => {
                plot.fixBrush();
            });
    
            this.diagPlotList.forEach(plot => {
                plot.fixBrush();
            });
        }
    
        //***************************************************************
        //********** About "distribRep/Regression" check boxes **********
        //***************************************************************
    
        appendDistribRepSelect() {
            const thisMPlot = this;
    
            d3.select(this.bindto + " .distribRepSelect").append("select")
                .on("change", function() {
                    const rep = SpConst.distribRepList[this.selectedIndex];
                    thisMPlot.setDistribType(rep.key === SpConst.histogramRep.key ? DistributionPlot.HISTO_REP : DistributionPlot.DENS_REP);
                })
                .selectAll("option")
                .data(SpConst.distribRepList)
                .enter().append("option")
                .text(function (d) { return d.label; })
                .attr("value", function (d) { return d.key; });
    
            const histoRep = (this.distribType & DistributionPlot.HISTO_REP) ? SpConst.histogramRep.key : SpConst.densityRep.key;
            const repIndex = SpConst.distribRepList.findIndex(distribRep => distribRep.key === histoRep);
            d3.select<HTMLSelectElement, string>(this.bindto + " .distribRepSelect > select")
                .property("selectedIndex", repIndex);
        }
    
        private initRegressionCB() {
            const thisMPlot = this;
    
            d3.select(`#${this.id()}_linearRegr`)
                .property("checked", (this.regressionType & RegressionPlot.LINEAR_REP) !== 0)
                .on("change", function() {
                    if (d3.select(this).property("checked")) {
                        thisMPlot.setRegressionType(thisMPlot.regressionType | RegressionPlot.LINEAR_REP);
                    }
                    else {
                        thisMPlot.setRegressionType(thisMPlot.regressionType ^ RegressionPlot.LINEAR_REP);
                    }
                });
    
            d3.select(`#${this.id()}_loess`)
                .property("checked", (this.regressionType & RegressionPlot.LOESS_REP) !== 0)
                .on("change", function() {
                    if (d3.select(this).property("checked")) {
                        thisMPlot.setRegressionType(thisMPlot.regressionType | RegressionPlot.LOESS_REP);
                    }
                    else {
                        thisMPlot.setRegressionType(thisMPlot.regressionType ^ RegressionPlot.LOESS_REP);
                    }
                });
        }
    
        appendContCsSelect() {
            const thisMPlot = this;
    
            d3.select(this.bindto + " .contCsSelect").append("select")
                .on("change", function() {
                    const contCsKey = SpConst.CONTINUOUS_CS_IDS[this.selectedIndex];
                    thisMPlot.setContinuousColorScale(contCsKey);
                })
                .selectAll("option")
                .data(SpConst.CONTINUOUS_CS_IDS)
                .enter().append("option")
                .text(function (d) { return d; })
                .attr("value", function (d) { return d; });
    
            const contCsIndex = SpConst.CONTINUOUS_CS_IDS.indexOf(this.continuousCsId);
            d3.select<HTMLSelectElement, string>(this.bindto + " .contCsSelect > select")
                .property("selectedIndex", contCsIndex);
        }
    
        appendCatCsSelect() {
            const thisMPlot = this;
    
            d3.select(this.bindto + " .catCsSelect").append("select")
                .on("change", function() {
                    const catCsKey = SpConst.CATEGORIAL_CS_IDS[this.selectedIndex];
                    thisMPlot.setCategoricalColorScale(catCsKey);
                })
                .selectAll("option")
                .data(SpConst.CATEGORIAL_CS_IDS)
                .enter().append("option")
                .text(function (d) { return d; })
                .attr("value", function (d) { return d; });
    
            const catCsIndex = SpConst.CATEGORIAL_CS_IDS.indexOf(this.categoricalCsId);
            d3.select<HTMLSelectElement, string>(this.bindto + " .catCsSelect > select")
                .property("selectedIndex", catCsIndex);
        }
    
        appendCorrTypeSelect() {
            const thisMPlot = this;
    
            const corrPlotTypes = [CorrPlot.EMPTY_REP, CorrPlot.CIRCLES_REP, CorrPlot.TEXT_REP, CorrPlot.ABS_TEXT_REP];
            d3.select(this.bindto + " .corrTypeSelect").append("select")
                .on("change", function() {
                    const corrPlotType = corrPlotTypes[this.selectedIndex];
                    thisMPlot.setCorrPlotType(corrPlotType);
                })
                .selectAll("option")
                .data(corrPlotTypes)
                .enter().append("option")
                .text(function (d) { return d; })
                .attr("value", function (d) { return d; });
    
            const corrTypeIndex = corrPlotTypes.indexOf(this.corrPlotType);
            d3.select<HTMLSelectElement, string>(this.bindto + " .corrTypeSelect > select")
                .property("selectedIndex", corrTypeIndex);
        }
    
        appendCorrCsSelect() {
            const thisMPlot = this;
    
            d3.select(this.bindto + " .corrCsSelect").append("select")
                .on("change", function() {
                    const contCsKey = SpConst.CONTINUOUS_CS_IDS[this.selectedIndex];
                    thisMPlot.setCorrPlotCS(contCsKey);
                })
                .selectAll("option")
                .data(SpConst.CONTINUOUS_CS_IDS)
                .enter().append("option")
                .text(function (d) { return d; })
                .attr("value", function (d) { return d; });
    
            const corrCsIndex = SpConst.CONTINUOUS_CS_IDS.indexOf(this.corrPlotCsId);
            d3.select<HTMLSelectElement, string>(this.bindto + " .corrCsSelect > select")
                .property("selectedIndex", corrCsIndex);
        }
    
        //**************************************************
        //********** API (called by R htmlwidget) **********
        //**************************************************
    
        // eslint-disable-next-line max-lines-per-function
        setZAxis(dim: string | null | undefined, dontRedraw?: boolean) {
            if (dim && !this.spData.columns[dim]) {
                console.error("setZAxis called with unknown dim:", dim);
                return;
            }
            const zAxisDim = this.zColumn === null 
                ? null 
                : this.zColumn.dim;
            if (dim === zAxisDim) {
                return;
            }

            const thisMPlot = this;
            this.zColumn = dim 
                ? this.spData.columns[dim]
                : null;
    
            this.scatterPlotList.forEach(plot => {
                const plotDim = plot.zColumn === null 
                    ? null 
                    : plot.zColumn.dim;
                if (plotDim !== dim) {
                    plot.setZColumn(thisMPlot.zColumn);
                    if (!dontRedraw) {
                        plot.draw(ScatterPlot.Z_AXIS);
                    }
                }
            });
    
            this.diagPlotList.forEach(plot => {
                const plotDim = plot.zColumn === null 
                    ? null 
                    : plot.zColumn.dim;
                if (plotDim !== dim) {
                    plot.setZColumn(thisMPlot.zColumn);
                    if (!dontRedraw) {
                        plot.draw(ScatterPlot.Z_AXIS);
                    }
                }
            });
    
            this.corrPlotList.forEach(plot => {
                const plotDim = plot.zColumn === null 
                    ? null 
                    : plot.zColumn.dim;
                if (plotDim !== dim) {
                    plot.setZColumn(thisMPlot.zColumn);
                    if (!dontRedraw) {
                        plot.draw(ScatterPlot.Z_AXIS);
                    }
                }
            });
    
            this.spData.dispatch.call(ScatterPlotMatrix.PLOT_EVENT, undefined, {
                type: ScatterPlotMatrix.ZAXIS_EVENT,
                value: dim
            });

            if (d3.select(this.bindto + " .mspDiv.withWidgets").size() !== 0) {
                d3.select(`#${this.id()}_zAxisUsed`).property("checked", this.zColumn !== null);
                if (this.zColumn !== null) {
                    const zAxisSelectNode = d3.select<HTMLSelectElement, unknown>(this.bindto + " .ParamSelect.ZAxis>select").node();
                    if (zAxisSelectNode) {
                        const selectedIndex = this.spData.dimensions.indexOf(this.zColumn.dim);
                        if (selectedIndex === -1) {
                            console.warn("Dim of Z axis not found => selectedIndex cannot be updated");
                        }
                        else {
                            zAxisSelectNode.selectedIndex = selectedIndex;
                        }
                    }
                }
            }
        }
        
        setDistribType(distribType: number) {
            if (distribType & (DistributionPlot.HISTO_REP | DistributionPlot.DENS_REP)) {
                this.distribType = distribType;
                this.scatterPlotList.forEach(plot => {
                    plot.distribRepChange(distribType);
                });
                this.diagPlotList.forEach(plot => {
                    plot.distribRepChange(distribType);
                });
            }
            else {
                console.error("Invalid distribution type code: " + distribType);
            }
        }
    
        setRegressionType(regressionType: number) {
            if (regressionType === 0 || regressionType & (RegressionPlot.LINEAR_REP | RegressionPlot.LOESS_REP)) {
                this.regressionType = regressionType;
                this.scatterPlotList.forEach(plot => {
                    plot.regressionRepChange(regressionType);
                });
            }
            else {
                console.error("Invalid regression type code: " + regressionType);
            }
        }
    
        setContinuousColorScale(continuousCsId: string) {
            if (SpConst.CONTINUOUS_CS_IDS.includes(continuousCsId)) {
                this.continuousCsId = continuousCsId;
                this.scatterPlotList.forEach(plot => {
                    plot.continuousCsId = continuousCsId;
                });
                this.diagPlotList.forEach(plot => {
                    plot.continuousCsId = continuousCsId;
                });
                this.updatePlots(ScatterPlot.PALETTE);
            }
            else {
                console.error("Unknown continuous color scale: " + continuousCsId);
            }
        }
    
        setCategoricalColorScale(categoricalCsId: string) {
            if (SpConst.CATEGORIAL_CS_IDS.includes(categoricalCsId)) {
                this.categoricalCsId = categoricalCsId;
                this.scatterPlotList.forEach(plot => {
                    plot.categoricalCsId = categoricalCsId;
                });
                this.diagPlotList.forEach(plot => {
                    plot.categoricalCsId = categoricalCsId;
                });
                this.corrPlotList.forEach(plot => {
                    plot.categoricalCsId = categoricalCsId;
                });
                this.updatePlots(ScatterPlot.PALETTE);
            }
            else {
                console.error("Unknown categorical color scale: " + categoricalCsId);
            }
        }

        setCorrPlotType(corrPlotType: string) {
            if ([CorrPlot.EMPTY_REP, CorrPlot.CIRCLES_REP, CorrPlot.TEXT_REP, CorrPlot.ABS_TEXT_REP].includes(corrPlotType)) {
                this.corrPlotType = corrPlotType;
                this.corrPlotList.forEach(plot => {
                    plot.repType = corrPlotType;
                    plot.draw(ScatterPlot.SHAPE);
                });
            }
            else {
                console.error("Unknown correlation plot type: " + corrPlotType);
            }
        }
    
        setCorrPlotCS(corrPlotCsId: string) {
            if (SpConst.CONTINUOUS_CS_IDS.includes(corrPlotCsId)) {
                this.corrPlotCsId = corrPlotCsId;
                this.corrPlotList.forEach(plot => {
                    plot.corrCsId = corrPlotCsId;
                });
                this.updatePlots(ScatterPlot.PALETTE);
            }
            else {
                console.error("Unknown correlation color scale: " + corrPlotCsId);
            }
        }
    
        setCutoffs(spCutoffsList: SpCutoffs[] | null) {
            this.spData.setCutoffs(spCutoffsList);
            this.fixBrush();
        }
        
        public highlightPoint(pointIndex: number | null) {
            if (this.scatterPlotList.length > 0) {
                this.spData.changeHlPoint(pointIndex, this.scatterPlotList[0], false);
            }
        }

        setKeptColumns(keptColumns: boolean[] | Record<string, boolean>) {
            const thisPlot = this;
            if (Array.isArray(keptColumns)) {
                this.spData.dimensions = Object.keys(this.spData.sampleData[0]).filter(
                    (_dim, i) => keptColumns[i]
                );
            }
            else {
                this.spData.dimensions = Object.keys(this.spData.sampleData[0]).filter(function(dim: string) {
                    let toKeep = thisPlot.spData.dimensions.includes(dim);
                    if (typeof keptColumns[dim] !== "undefined") {
                        toKeep = keptColumns[dim];
                    }
                    return toKeep;
                });
            }
            this.adjustVisibleDimensions();

            this.tilesNumberChanged();
            this.xBrushSlider.update();
            this.yBrushSlider.update();
        }
    
        getPlotConfig(): SpmConfig {
            const allDimensions = Object.keys(this.spData.sampleData[0]);

            const controlWidgets = d3.select(this.bindto + " .mspDiv").classed("withWidgets");

            const categorical = allDimensions.map(dim => this.spData.columns[dim]
                ? this.spData.columns[dim].categories
                : null
            );
            const inputColumns = allDimensions.map(dim => this.spData.columns[dim] && this.spData.columns[dim].ioType === Column.INPUT);

            const keptColumns = allDimensions.map(dim => this.spData.dimensions.includes(dim));

            const zAxisDim = this.zColumn === null 
                ? null 
                : this.zColumn.dim;

            const columnLabels = allDimensions.map(dim => this.spData.columns[dim] && this.spData.columns[dim].label
                ? this.spData.columns[dim].label
                : dim
            );

            return {
                data: [] as unknown as d3.DSVRowArray<string>,
                rowLabels: this.spData.rowLabels,
                categorical: categorical,
                inputColumns: inputColumns,
                keptColumns: keptColumns,
                cutoffs: this.spData.getXYCutoffs(),
                zAxisDim: zAxisDim,
                distribType: this.distribType,
                regressionType: this.regressionType,
                corrPlotType: this.corrPlotType,
                corrPlotCS: this.corrPlotCsId,
                rotateTitle: this.rotateTitle,
                columnLabels: columnLabels,
                continuousCS: this.continuousCsId,
                categoricalCS: this.categoricalCsId,
                mouseMode: this.mouseMode,
                controlWidgets: controlWidgets,
                cssRules: this.style.cssRules,
                plotProperties: this.style.plotProperties,
                slidersPosition: {
                    dimCount: this.visibleDimCount,
                    xStartingDimIndex: this.xStartingDimIndex,
                    yStartingDimIndex: this.yStartingDimIndex
                }
            };
        }
    }