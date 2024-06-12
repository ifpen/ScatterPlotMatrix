import * as d3 from "d3";
import { Column } from "./column";
import { DistributionPlot } from "./distributionPlot";
import { PointsPlot } from "./pointsPlot";
import { RegressionPlot } from "./regressionPlot";
import { ScatterPlot } from "./scatterPlot";
import { SelectionPad } from "./selectionPad";
import { SpConst, MspConfig, HlPointEvent, UpdateType, SpCutoffs } from "./spConst";
import { SpData } from "./spData";
import { Style } from "./style";
import { VisibilityPad } from "./visibilityPad";

    export class MultipleScatterPlot {
        static readonly margin = { t: 15, r: 10, b: 0, l: 0 };
    
        static readonly axesClasses = ["XAxis", "YAxis", "ZAxis"];
    
        static readonly grid = { nCol: 3, nRow: 3 };
    
        static readonly PLOT_EVENT = SpData.PLOT_EVENT;
    
        static readonly CUTOFF_EVENT = SpData.CUTOFF_EVENT;
    
        static readonly HL_POINT_EVENT = SpData.HL_POINT_EVENT;

        static readonly POINT_CLICK_EVENT = SpData.POINT_CLICK_EVENT;
    
        static readonly SELECTION_EVENT = "selectionChange";
    
        bindto: string;
    
        spData: SpData;
    
        width = 900;
    
        height = 750;
    
        scatterPlotList: ScatterPlot[] = [];
        
        mouseMode = SpConst.tooltipMouse.key;
    
        legendVisibility = true;
    
        distribVisibility = true;
    
        distribType = 
            // DistributionPlot.DENS_REP;
            // DistributionPlot.DENS_REP |
            DistributionPlot.HISTO_REP;
    
        regressionType = 
            0;
            // RegressionPlot.LOESS_REP;
            // RegressionPlot.LOESS_REP |
            // RegressionPlot.LINEAR_REP;
    
        continuousCsId: string = SpConst.CONTINUOUS_CS_IDS[0];
    
        categoricalCsId: string = SpConst.CATEGORIAL_CS_IDS[0];
    
        selectionPad: SelectionPad;
    
        visibilityPad: VisibilityPad;
    
        style: Style;

        useControlWidgets = false;

        constructor(id: string, width: number, height: number) {
            this.bindto = "#" + id;
            this.style = new Style(this.bindto);
            this.setSize(width, height);
    
            this.visibilityPad = new VisibilityPad(this);
            this.selectionPad = new SelectionPad(this);
        }
    
        public resize(width: number, height: number) {
            this.setSize(width, height);
    
            d3.select(this.bindto + " .MultiPlot svg")
                .attr("width", this.width + MultipleScatterPlot.margin.l + MultipleScatterPlot.margin.r)
                .attr("height", this.getHeight() + MultipleScatterPlot.margin.b + MultipleScatterPlot.margin.t);
    
            this.removePlots();
            this.updatePlots(ScatterPlot.INIT);
        }
    
        private setSize(width: number, height: number) {
            this.width = width - MultipleScatterPlot.margin.l - MultipleScatterPlot.margin.r;
            this.height = height - MultipleScatterPlot.margin.b - MultipleScatterPlot.margin.t;
        }
    
        private getHeight() {
            // Try to take into account the height of 'controlWidgets'
            if (this.useControlWidgets) {
                const controlDivNode = d3.select<HTMLElement, unknown>(this.bindto + " .controlDiv").node();
                if (controlDivNode !== null) {
                    const controlDivHeight = controlDivNode.getBoundingClientRect().height;
                    if (this.height > controlDivHeight) {
                        return this.height - controlDivHeight;
                    }
                }
            }
            return this.height;
        }

        public removePlots() {
            this.scatterPlotList.forEach(plot => {
                plot.removePlot();
            });
        }
    
        public id() {
            return this.bindto.substring(1);
        }
    
        public generate(config: MspConfig) {
            if (d3.select(this.bindto).empty()) {
                throw new Error("'bindto' dom element not found:" + this.bindto);
            }
            this.style.initWith(config.cssRules, config.plotProperties);
            this.scatterPlotList.splice(0, this.scatterPlotList.length);
            this.initData(config);
            
            this.useControlWidgets = config.controlWidgets ? config.controlWidgets : false;
    
            this.buildMainDomElements();
            this.visibilityPad.generate(config.visibilityPadId, config.visiblePlots);
            this.selectionPad.generate(config.selectionPadId).update();
            this.appendDistribRepSelect();
            this.appendContCsSelect();
            this.appendCatCsSelect();
            this.appendXAxisSelector();
            this.appendYAxisSelector();
            this.appendZAxisSelector();
            this.initLegendVisibilityCB();
            this.initZAxisUsedCB();
            this.appendMouseModeSelect();
            this.initRegressionCB();
            this.selectionPad.update();
            
            this.appendPlotSvg();
    
            this.spData.on(SpData.MOUSE_OVER_POINT_EVENT, MultipleScatterPlot.prototype.mouseOverEvent.bind(this));

            this.updatePlots(ScatterPlot.INIT);
            this.selectionPad.sendSelectionEvent();
    
            return this;
        }
    
        on<T extends EventTarget>(
            type: string,
            callback: (_this: T, ..._args: any[]) => void
        ) {
            this.spData.dispatch.on(type, callback);
        }
    
        private mouseOverEvent(hlEvent: HlPointEvent) {
            if (hlEvent.pointIndex === null) {
                new PointsPlot(hlEvent.scatterPlot).mouseout();
            }
            else {
                new PointsPlot(hlEvent.scatterPlot).mouseover(this.spData.sampleData[hlEvent.pointIndex], hlEvent.pointIndex, this.scatterPlotList);
            }
        }
    
        // eslint-disable-next-line max-lines-per-function
        initData(config: MspConfig) {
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

            this.legendVisibility = typeof config.legendVisibility === "boolean" ? config.legendVisibility : true;

            this.spData = new SpData(config);
            this.spData.updateCutRowsAttributes();
            this.spData.on(SpData.ROW_FILTER_EVENT, MultipleScatterPlot.prototype.rowFilterChange.bind(this));
    
            for (let j = 0; j < MultipleScatterPlot.grid.nRow; j++) {
                for (let i = 0; i < MultipleScatterPlot.grid.nCol; i++) {
                    this.pushNewSP(i, j);
                }
            }
            this.initAxes(config);
        }
    
        private initAxes(config: MspConfig) {
            if (this.checkAxesConfig(config.xAxisDim, "config.xAxisDim")) {
                for (let i = 0; i < this.scatterPlotList.length; i++) {
                    if (typeof config.xAxisDim === "string") {
                        this.scatterPlotList[i].setXColumn(this.spData.columns[config.xAxisDim]);
                    }
                    if (Array.isArray(config.xAxisDim)) {
                        this.scatterPlotList[i].setXColumn(this.spData.columns[config.xAxisDim[i]]);
                    }
                }
            }

            if (this.checkAxesConfig(config.yAxisDim, "config.yAxisDim")) {
                for (let i = 0; i < this.scatterPlotList.length; i++) {
                    if (typeof config.yAxisDim === "string") {
                        this.scatterPlotList[i].setYColumn(this.spData.columns[config.yAxisDim]);
                    }
                    if (Array.isArray(config.yAxisDim)) {
                        this.scatterPlotList[i].setYColumn(this.spData.columns[config.yAxisDim[i]]);
                    }
                }
            }

            if (this.checkAxesConfig(config.zAxisDim, "config.zAxisDim")) {
                for (let i = 0; i < this.scatterPlotList.length; i++) {
                    if (typeof config.zAxisDim === "string") {
                        this.scatterPlotList[i].setZColumn(this.spData.columns[config.zAxisDim]);
                    }
                    if (Array.isArray(config.zAxisDim)) {
                        const zAxisDim = config.zAxisDim[i];
                        this.scatterPlotList[i].setZColumn(zAxisDim ? this.spData.columns[zAxisDim] : null);
                    }
                }
            }
        }
    
        private checkAxesConfig(configDim: (string | null)[] | string | null | undefined, configLabel: string) {
            if (typeof configDim === "string" && 
                typeof this.spData.columns[configDim] === "undefined") {
                console.error(`Unknown '${configLabel}':${configDim}`);
                return false;
            }
            if (Array.isArray(configDim)) {
                if (configDim.length !== 9) {
                    console.error(`'${configLabel}' is an array but its length is not 9`);
                    return false;
                }
                for (let i = 0; i < 9; i++) {
                    const axisDim = configDim[i];
                    if (typeof axisDim === "string" && 
                        typeof this.spData.columns[axisDim] === "undefined") {
                        console.error(`Unknown '${configLabel}[${i}]':${axisDim}`);
                        return false;
                    }
                }
            }
            return true;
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
        }
        
        private pushNewSP(i: number, j: number) {
            const scatterPlot = new ScatterPlot(
                this.spData, { 
                    bindto: this.bindto,
                    index: i + MultipleScatterPlot.grid.nCol * j,
                    row: j, 
                    col: i, 
                    regressionType: this.regressionType,
                    mouseMode: this.mouseMode,
                    continuousCsId: this.continuousCsId,
                    categoricalCsId: this.categoricalCsId,
                    distribVisibility: this.distribVisibility,
                    distribType: this.distribType,
                    corrPlotType: "unused",
                    corrPlotCsId: "unused",
                    axisVisibility: { 
                        xTitle: true,
                        xValues: true,
                        yTitle: true,
                        yValues: true
                    },
                    style: this.style
                }
            );
            this.scatterPlotList.push(scatterPlot);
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
            optionalPlotsDiv.append("div")
                .attr("class", "contCsDiv")
                .html("Continuous Color Scale: <span class=\"contCsSelect\"></span>");
            optionalPlotsDiv.append("div")
                .html("Categorical Color Scale: <span class=\"catCsSelect\"></span>");
    
            const visibilityDiv = controlDiv.append("div")
                .attr("class", "visibilityDiv");
            visibilityDiv.append("div")
                .attr("class", "visibilityLabel")
                .text("Toggle plots to display");
            visibilityDiv.append("div")
                .attr("class", "visibilityPad");
    
            const selectionDiv = controlDiv.append("div")
                .attr("class", "selectionDiv");
            selectionDiv.append("div")
                .attr("class", "selectionLabel")
                .text("Select plots to customize");
            selectionDiv.append("div")
                .attr("class", "selectionPad");
    
            const customDiv = controlDiv.append("div")
                .attr("class", "customDiv");
            customDiv.append("div")
                .attr("class", "customLabel")
                .text("Customize selected plots");
            customDiv.append("div")
                .attr("class", "xParamDiv")
                .html("X Axis: <span class=\"ParamSelect XAxis\"></span>");
            customDiv.append("div")
                .attr("class", "yParamDiv")
                .html("Y Axis: <span class=\"ParamSelect YAxis\"></span>");
            customDiv.append("div")
                .attr("class", "zAxisUsedDiv")
                .html(`<input type="checkbox" id="${this.id()}_zAxisUsed" name="zAxisUsed" checked> <label for="${this.id()}_zAxisUsed">Use Z Axis</label>`);
            customDiv.append("div")
                .attr("class", "zParamDiv")
                .html("Z Axis: <span class=\"ParamSelect ZAxis\"></span>");
    
            const csDiv = controlDiv.append("div")
                .attr("class", "csDiv");
            csDiv.append("div")
                .attr("class", "legendVisibilityDiv")
                .html(`<input type="checkbox" id="${this.id()}_legendVisibility" name="legendVisibility" checked> <label for="${this.id()}_legendVisibility">Display Legend</label>`);
    
            csDiv.append("div")
                .attr("class", "mouseModeDiv")
                .html("Mouse mode: <span class=\"mouseModeSelect\"></span>");
    
            mspDiv.append("div").attr("class", "MultiPlot");
        }
    
        private appendPlotSvg() {
            const mspSvg = d3.select(this.bindto + " .MultiPlot")
                .append("svg")
                .attr("width", this.width + MultipleScatterPlot.margin.l + MultipleScatterPlot.margin.r)
                .attr("height", this.getHeight() + MultipleScatterPlot.margin.b + MultipleScatterPlot.margin.t);
            mspSvg.append("g")
                .attr("transform", "translate(" + MultipleScatterPlot.margin.l + "," + MultipleScatterPlot.margin.t + ")")
                .attr("class", "mspGroup");
    
            this.appendSvgDefs();
        }
    
        private appendSvgDefs() {
            const svg = d3.select(this.bindto + " svg");
            const defs = svg.append("defs");
    
            defs.append("clipPath")
                .attr("id", `${this.id()}-tile-clip`)
                .append("rect");
            defs.append("clipPath")
                .attr("id", `${this.id()}-x-clip`)
                .append("rect");
            defs.append("clipPath")
                .attr("id", `${this.id()}-y-clip`)
                .append("rect");
        }
    
        // eslint-disable-next-line max-lines-per-function
        updatePlots(updateType: UpdateType) {
            const thisMPlot = this;
    
            const mspGroup = d3.select(this.bindto + " .MultiPlot .mspGroup");
    
            if (updateType & (ScatterPlot.INIT | ScatterPlot.RANGE)) {
                const tileWidth = (this.width / this.visibilityPad.nCol) 
                    - ScatterPlot.margin.l - ScatterPlot.margin.r 
                    - (this.legendVisibility ? ScatterPlot.cslTotalWidth : 0);
                const tileHeight = (this.getHeight() / thisMPlot.visibilityPad.nRow) 
                    - ScatterPlot.margin.t - ScatterPlot.margin.b;
    
                this.scatterPlotList.forEach(plot => {
                    plot.height = tileHeight;
                    plot.width = tileWidth;
                });
    
                d3.select(`${this.bindto}-tile-clip > rect`)
                    .attr("x", tileWidth * this.distribRatio())
                    .attr("y", ScatterPlot.padding.t)
                    .attr("width", tileWidth * (1 - this.distribRatio()) - ScatterPlot.padding.r)
                    .attr("height", tileHeight * (1 - this.distribRatio()) - ScatterPlot.padding.t);
                d3.select(`${this.bindto}-x-clip > rect`)
                    .attr("x", tileWidth * this.distribRatio())
                    .attr("y", tileHeight * (1 - this.distribRatio()))
                    .attr("width", tileWidth * (1 - this.distribRatio()) - ScatterPlot.padding.r)
                    .attr("height", tileHeight * this.distribRatio());
                d3.select(`${this.bindto}-y-clip > rect`)
                    .attr("y", ScatterPlot.padding.t)
                    .attr("width", tileWidth * this.distribRatio())
                    .attr("height", tileHeight * (1 - this.distribRatio()) - ScatterPlot.padding.t);
            }
    
            if (updateType & ScatterPlot.INIT) {
                const scatterPlot = mspGroup.selectAll(".scatterPlot")
                    .data(this.visibilityPad.visibleScatterPlots())
                    .enter().append("g")
                    .attr("class", "scatterPlot")
                    .attr("transform", function (plot) {
                        return `translate(${thisMPlot.xScatterPlot(plot)}, ${thisMPlot.yScatterPlot(plot)})`;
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
    
            mspGroup.selectAll(".cslGroup").style("display", this.legendVisibility ? "block" : "none");
    
            if (updateType & ScatterPlot.INIT) {
                this.fixBrush();
                this.style.applyCssRules();
            }
    }
    
        private xScatterPlot(plot: ScatterPlot) {
            const vcell = this.visibilityPad.vcell(plot);
            return vcell.vcol * this.width / this.visibilityPad.nCol + ScatterPlot.margin.l;
        }
    
        private yScatterPlot(plot: ScatterPlot) {
            const vcell = this.visibilityPad.vcell(plot);
            return vcell.vrow * this.getHeight() / this.visibilityPad.nRow + ScatterPlot.margin.t;
        }
    
        private distribRatio() {
            return this.distribVisibility
                ? ScatterPlot.DISTRIB_RATIO
                : 0;
        }
    
        //************************************
        //********** Axes Selectors **********
        //************************************
    
        private appendXAxisSelector() {
            const thisMPlot = this;

            const plot = [...this.selectionPad.selectedPlots][0];
    
            d3.select(this.bindto + " .ParamSelect.XAxis")
                .append("select")
                .on("change", function () {
                    thisMPlot.setXAxis(thisMPlot.spData.dimensions[this.selectedIndex]);
                })
                .selectAll("option")
                .data(this.spData.dimensions)
                .enter().append("option")
                .text(function (d) { return d; })
                .attr("value", function (d) { return d; });

            const paramIndex = this.spData.dimensions.indexOf(plot.xColumn.dim);
            d3.select<HTMLSelectElement, string>(this.bindto + " .ParamSelect.XAxis > select")
                .property("selectedIndex", paramIndex);
        }
    
        private appendYAxisSelector() {
            const thisMPlot = this;

            const plot = [...this.selectionPad.selectedPlots][0];
    
            d3.select(this.bindto + " .ParamSelect.YAxis")
                .append("select")
                .on("change", function () {
                    thisMPlot.setYAxis(thisMPlot.spData.dimensions[this.selectedIndex]);
                })
                .selectAll("option")
                .data(this.spData.dimensions)
                .enter().append("option")
                .text(function (d) { return d; })
                .attr("value", function (d) { return d; });

            const paramIndex = this.spData.dimensions.indexOf(plot.yColumn.dim);
            d3.select<HTMLSelectElement, string>(this.bindto + " .ParamSelect.YAxis > select")
                .property("selectedIndex", paramIndex);
        }
    
        private appendZAxisSelector() {
            const thisMPlot = this;

            const plot = [...this.selectionPad.selectedPlots][0];
    
            d3.select(this.bindto + " .ParamSelect.ZAxis")
                .append("select")
                .on("change", function () {
                    thisMPlot.setZAxis(thisMPlot.spData.dimensions[this.selectedIndex]);
                })
                .selectAll("option")
                .data(this.spData.dimensions)
                .enter().append("option")
                .text(function (d) { return d; })
                .attr("value", function (d) { return d; });

            if (plot.zColumn !== null) {
                const paramIndex = this.spData.dimensions.indexOf(plot.zColumn.dim);
                d3.select<HTMLSelectElement, string>(this.bindto + " .ParamSelect.ZAxis > select")
                    .property("selectedIndex", paramIndex);
            }
        }
    
        //********************************************************************
        //********** About "LegendVisibility/ZAxisUsed" check boxes **********
        //********************************************************************
    
        private initLegendVisibilityCB() {
            const thisMPlot = this;
    
            d3.select(`#${this.id()}_legendVisibility`)
                .property("checked", this.legendVisibility)
                .on("change", function() {
                    thisMPlot.legendVisibility = d3.select(this).property("checked");
                    // 'range' is to update when the visibility of color scale legend is changed
                    thisMPlot.updatePlots(ScatterPlot.RANGE);
                });
        }
    
        private initZAxisUsedCB() {
            const plot = [...this.selectionPad.selectedPlots][0];
            d3.select(`#${this.id()}_zAxisUsed`)
                .property("checked", plot.zColumn !== null)
                .on("change", MultipleScatterPlot.prototype.updateZAxisFromGui.bind(this));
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
    
        changeLegendVisibility(visible: boolean) {
            this.legendVisibility = visible;
            // 'range' is to update when the visibility of color scale legend is changed
            this.updatePlots(ScatterPlot.RANGE);
        }
    
        //******************************************************
        //********** "Tooltip/Filter/Zoom" select box **********
        //******************************************************
    
        private appendMouseModeSelect() {
            const thisMPlot = this;
            d3.select(this.bindto + " .mouseModeSelect").append("select")
                .on("change", MultipleScatterPlot.prototype.mouseModeChange.bind(thisMPlot))
                .selectAll("option")
                .data(SpConst.mouseModeList)
                .enter().append("option")
                .text(function (d) { return d.label; })
                .attr("value", function (d) { return d.key; });
    
            const modeIndex = SpConst.mouseModeList.findIndex(mode => mode.key === this.mouseMode);
            d3.select<HTMLSelectElement, string>(this.bindto + " .mouseModeSelect > select")
                .property("selectedIndex", modeIndex);
        }
    
        mouseModeChange() {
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
    
            d3.select<HTMLSelectElement, string>(this.bindto + " .mouseModeSelect > select")
                .property("selectedIndex", modeIndex);
    
            this.fixBrush();
        }
    
        fixBrush() {
            this.scatterPlotList.forEach(plot => {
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
    
        //**************************************************
        //********** API (called by R htmlwidget) **********
        //**************************************************
    
        setXAxis(dim: string) {
            this.selectionPad.setXAxis(dim);
        }
        
        setYAxis(dim: string) {
            this.selectionPad.setYAxis(dim);
        }
        
        setZAxis(dim: string | null) {
            this.selectionPad.setZAxis(dim);
        }
        
        setDistribType(distribType: number) {
            if (distribType & (DistributionPlot.HISTO_REP | DistributionPlot.DENS_REP)) {
                this.distribType = distribType;
                this.scatterPlotList.forEach(plot => {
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
                this.updatePlots(ScatterPlot.PALETTE);
            }
            else {
                console.error("Unknown categorical color scale: " + categoricalCsId);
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

        getPlotConfig(): MspConfig {
            const allDimensions = Object.keys(this.spData.sampleData[0]);
            return {
                data: [] as unknown as d3.DSVRowArray<string>,
                rowLabels: this.spData.rowLabels,
                categorical: allDimensions.map(dim => this.spData.columns[dim]
                    ? this.spData.columns[dim].categories
                    : null
                ),
                inputColumns: allDimensions.map(dim => this.spData.columns[dim] && this.spData.columns[dim].ioType === Column.INPUT),
                keptColumns: allDimensions.map(dim => this.spData.dimensions.includes(dim)),
                cutoffs: this.spData.getXYCutoffs(),
                xAxisDim: this.scatterPlotList.map(sp => sp.xColumn.dim),
                yAxisDim: this.scatterPlotList.map(sp => sp.yColumn.dim),
                zAxisDim: this.scatterPlotList.map(sp => sp.zColumn ? sp.zColumn.dim : null),
                visiblePlots: this.scatterPlotList.map(sp => this.visibilityPad.visible(sp)),
                distribType: this.distribType,
                regressionType: this.regressionType,
                columnLabels: allDimensions.map(dim => this.spData.columns[dim]
                    ? this.spData.columns[dim].label
                    : dim
                ),
                continuousCS: this.continuousCsId,
                categoricalCS: this.categoricalCsId,
                mouseMode: this.mouseMode,
                legendVisibility: this.legendVisibility,
                visibilityPadId: "",
                selectionPadId: "",
                controlWidgets: d3.select(this.bindto + " .mspDiv").classed("withWidgets"),
                cssRules: this.style.cssRules,
                plotProperties: this.style.plotProperties
            };
        }
    }