import * as d3 from "d3";
import { Orientation, SpConst, UpdateType } from "./spConst";
import { DistributionData } from "./distributionData";
import { Column } from "./column";
import { Style } from "./style";
import { RegressionPlot } from "./regressionPlot";
import { ExpFormat } from "./expFormat";
import { SpData } from "./spData";

export type RepType = number;

export type Filtering = number;

export type CatDescription = {
    column: Column, 
    catIndex: number
};

type DpConfig = {
    bindto: string;
    orientation: Orientation;
    mouseMode: string;
    categoricalCsId: string;
    distribType: number;
    style: Style
};
    export class DistributionPlot {

        static readonly HOR: Orientation = "Horizontal";

        static readonly VER: Orientation = "Vertical";

        static readonly NO_FILTER: Filtering = 0;

        static readonly CUT_FILTER: Filtering = 1;

        static readonly SUB_FILTER: Filtering = 1 << 1;

        static readonly DENS_REP: RepType = 1;

        static readonly HISTO_REP: RepType = 1 << 1;

        bindto: string;

        spData: SpData;

        column: Column;

        orientation: Orientation;

        mouseMode: string;

        distribType: number;

        valuesScale: d3.ScaleLinear<number, number> = d3.scaleLinear();

        mainDistrib: DistributionData;

        subDistribList: DistributionData[];

        subColorScale: d3.ScaleOrdinal<number, string>;

        zColumn: Column | null = null;

        style: Style;

        xPlot = 0;

        yPlot = 0;

        plotIndex = 0;

        constructor(spData: SpData, column: Column, dpConfig: DpConfig, plotIndex: number, xPlot: number, yPlot: number) {
            this.bindto = dpConfig.bindto;
            this.spData = spData;
            this.mouseMode = dpConfig.mouseMode;
            this.distribType = dpConfig.distribType;
            this.column = column;
            this.orientation = dpConfig.orientation;
            this.style = dpConfig.style;
            this.plotIndex = plotIndex;
            this.xPlot = xPlot;
            this.yPlot = yPlot;

            this.valuesScale.domain(this.column.domain());
            if (this.column.categories === null) {
                this.valuesScale.nice();
            }

            this.mainDistrib = new DistributionData(this);
            this.subDistribList = [];
            this.subColorScale = SpConst.CATEGORIAL_CS[dpConfig.categoricalCsId];
        }

        generate(
            distribGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>, 
            clipSelector?: string
        ) {
            const plotClass = this.orientation === DistributionPlot.HOR ? "hor distribPlot" : "ver distribPlot";
            const distribPlot = distribGroup.append("g").attr("class", plotClass);
            if (clipSelector) {
                distribPlot.attr("clip-path", "url("+ clipSelector + ")")
            }

            const uncut = distribPlot.append("g").attr("class", "uncut");
            const cut = distribPlot.append("g").attr("class", "cut");
            
            // About density plots
            cut.append("g").attr("class", "pdfGroup");
            cut.append("g").attr("class", "subPdfGroup");

            uncut.append("g").attr("class", "pdfGroup");
            uncut.append("g").attr("class", "subPdfGroup");

            // About histograms
            cut.append("g").attr("class", "histoGroup");
            cut.append("g").attr("class", "subHistoGroup");

            uncut.append("g").attr("class", "histoGroup");
            uncut.append("g").attr("class", "subHistoGroup");

            return this;
        }

        useDensityRep() {
            return (this.distribType & DistributionPlot.DENS_REP) !== 0 && this.column.categories === null;
        }

        useHistogramRep() {
            return (this.distribType & DistributionPlot.HISTO_REP) !== 0 || this.column.categories !== null;
        }

        colorScale(colorScale: d3.ScaleOrdinal<number, string>) {
            this.subColorScale = colorScale;
            return this;
        }

        update(
            updateType: UpdateType,
            distribGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>
        ) {
            if (this.orientation === DistributionPlot.HOR) {
                this.updateHor(updateType, distribGroup);
            }
            else {
                this.updateVer(updateType, distribGroup);
            }
        }

        private updateVer(
            _updateType: UpdateType,
            distribGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>
        ) {
            this.updateVerDensityPlot(distribGroup, DistributionPlot.SUB_FILTER);
            this.updateVerDensityPlot(distribGroup, DistributionPlot.SUB_FILTER | DistributionPlot.CUT_FILTER);

            this.updateVerDensityPlot(distribGroup, DistributionPlot.CUT_FILTER);
            this.updateVerDensityPlot(distribGroup, DistributionPlot.NO_FILTER);

            this.updateVerHistogram(distribGroup, DistributionPlot.SUB_FILTER);
            this.updateVerHistogram(distribGroup, DistributionPlot.SUB_FILTER | DistributionPlot.CUT_FILTER);

            this.updateVerHistogram(distribGroup, DistributionPlot.CUT_FILTER);
            this.updateVerHistogram(distribGroup, DistributionPlot.NO_FILTER);
        }

        private updateHor(
            _updateType: UpdateType,
            distribGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>
        ) {
            this.updateHorDensityPlot(distribGroup, DistributionPlot.SUB_FILTER);
            this.updateHorDensityPlot(distribGroup, DistributionPlot.SUB_FILTER | DistributionPlot.CUT_FILTER);

            this.updateHorDensityPlot(distribGroup, DistributionPlot.CUT_FILTER);
            this.updateHorDensityPlot(distribGroup, DistributionPlot.NO_FILTER);

            this.updateHorHistogram(distribGroup, DistributionPlot.SUB_FILTER);
            this.updateHorHistogram(distribGroup, DistributionPlot.SUB_FILTER | DistributionPlot.CUT_FILTER);

            this.updateHorHistogram(distribGroup, DistributionPlot.CUT_FILTER);
            this.updateHorHistogram(distribGroup, DistributionPlot.NO_FILTER);
        }

        private plotVisibility(
            repType: RepType,
            filtering: Filtering
        ) {
            // if plot is about data coming from cutoff
            if (filtering & DistributionPlot.CUT_FILTER) {
                // if plot is about data coming from sub data
                if (filtering & DistributionPlot.SUB_FILTER) {
                    // plot is visible if sub data are available
                    return this.subDistribList.length !== 0;
                }
                else {
                    // plot is visible if sub data are not available
                    return this.subDistribList.length === 0;
                }
            }
            // if plot is not about data coming from cutoff
            else {
                // plot is not visible if data comes from sub data
                if (filtering & DistributionPlot.SUB_FILTER) {
                    return false;
                }
                else {
                    // if plot is an histogram
                    if (repType & DistributionPlot.HISTO_REP) {
                        // plot is visible if data have same domain for cut and uncut
                        return DistributionPlot.equalsDomain(this.mainDistrib.cutHistoScale.domain(), this.mainDistrib.uncutHistoScale.domain());
                    }
                    else {
                        // plot is visible if it's a density plot and data comes from all data
                        return true;
                    }
                }
            }
        }

        private updateHorDensityPlot(
            distribGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>,
            filtering: Filtering
        ) {
            const thisPlot = this;

            const dataList = filtering & DistributionPlot.SUB_FILTER ? this.subDistribList : [this.mainDistrib];

            const cutClass = filtering & DistributionPlot.CUT_FILTER ? ".cut" : ".uncut";
            const pdfClass = filtering & DistributionPlot.SUB_FILTER ? ".subPdfGroup" : ".pdfGroup";
            const plotGroup = distribGroup.select(`.hor ${cutClass} ${pdfClass}`);

            if (this.useDensityRep() && this.plotVisibility(DistributionPlot.DENS_REP, filtering)) {
                plotGroup.style("display", null);
            }
            else {
                plotGroup.style("display", "none");
                return;
            }

            const densPath = plotGroup.selectAll<SVGPathElement, DistributionData>("path").data(dataList)
                .join(
                    enter => enter.append("path"),
                    update => update,
                    exit => exit.remove()
                )
                .attr("fill", (_data, dataIndex) => this.fillColor(dataIndex, filtering))
                .attr("d", function(data: DistributionData) {
                    let density = filtering & DistributionPlot.CUT_FILTER ? data.cutDensity : data.uncutDensity;
                    if (!density) {
                        console.error("DistributionPlot.update called but no density computed");
                        density = [[0,0]];
                    }
                    const densityScale = filtering & DistributionPlot.CUT_FILTER ? data.cutDensityScale : data.uncutDensityScale;
                    const lineGenerator = d3.line()
                        .curve(d3.curveNatural)
                        .x(d => {
                            const x = thisPlot.valuesScale(d[0]);
                            return DistributionPlot.undef2Nan(x);
                        })
                        .y(d => { 
                            const y = densityScale(d[1]);
                            return DistributionPlot.undef2Nan(y);
                        });
                    return lineGenerator(density);
                });
            thisPlot.densMouse(densPath, filtering);
        }

        private updateVerDensityPlot(
            distribGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>,
            filtering: Filtering
        ) {
            const thisPlot = this;

            const dataList = filtering & DistributionPlot.SUB_FILTER ? this.subDistribList : [this.mainDistrib];

            const cutClass = filtering & DistributionPlot.CUT_FILTER ? ".cut" : ".uncut";
            const pdfClass = filtering & DistributionPlot.SUB_FILTER ? ".subPdfGroup" : ".pdfGroup";
            const plotGroup = distribGroup.select(`.ver ${cutClass} ${pdfClass}`);

            if (this.useDensityRep() && this.plotVisibility(DistributionPlot.DENS_REP, filtering)) {
                plotGroup.style("display", null);
            }
            else {
                plotGroup.style("display", "none");
                return;
            }

            const densPath = plotGroup.selectAll<SVGPathElement, DistributionData>("path").data(dataList)
                .join(
                    enter => enter.append("path"),
                    update => update,
                    exit => exit.remove()
                )
                .attr("fill", (_data, dataIndex) => this.fillColor(dataIndex, filtering))
                .attr("d", function(data: DistributionData) {
                    let density = filtering & DistributionPlot.CUT_FILTER ? data.cutDensity : data.uncutDensity;
                    if (!density) {
                        console.error("DistributionPlot.update called but no density computed");
                        density = [[0,0]];
                    }
                    const densityScale = filtering & DistributionPlot.CUT_FILTER ? data.cutDensityScale : data.uncutDensityScale;
                    const lineGenerator = d3.line()
                        .curve(d3.curveBasis)
                        .x(d => {
                            const x = densityScale(d[1]);
                            return DistributionPlot.undef2Nan(x);
                        })
                        .y(d => {
                            const y = thisPlot.valuesScale(d[0]);
                            return DistributionPlot.undef2Nan(y);
                        });
                    return lineGenerator(density);
                });
            thisPlot.densMouse(densPath, filtering);
        }

        // eslint-disable-next-line max-lines-per-function
        private densMouse(
            densPath: d3.Selection<SVGPathElement, DistributionData, d3.BaseType, unknown>,
            filtering: Filtering
        ) {
            if (filtering & DistributionPlot.CUT_FILTER) {
                const thisPlot = this;

                densPath
                    // eslint-disable-next-line max-lines-per-function
                    .on("mouseover", function(_event, data) {
                        if (thisPlot.mouseMode !== SpConst.tooltipMouse.key) {
                            return;
                        }
                        const dataIndex = densPath.nodes().indexOf(this);
                        d3.select(this).attr("fill", thisPlot.fillColor(dataIndex, filtering, 3));
                        thisPlot.pdfDisplay(filtering, dataIndex, false);
                
                        const tooltipLocation = thisPlot.tooltipLocation()
                
                        d3.select(thisPlot.bindto + " .mspTooltip").remove();
                        const mspDiv = d3.select(thisPlot.bindto + " .mspDiv")
                        const tooltip = mspDiv.append("div")
                            .attr("class", "mspTooltip")
                            .style("display", "block")
                            .style("left", tooltipLocation[0] + "px")
                            .style("top", tooltipLocation[1] + "px");
                        tooltip.append("div")
                            .attr("class", "title")
                            .html("Density Curve");
                        tooltip.append("div")
                            .html(`<span class="pdfColumn">Marginal distribution for</span>: <span class="pdfColumnLabel">${thisPlot.column.labelText()}`);
                        if (data.violinCatDescription) {
                            const category = (data.violinCatDescription.column.categories) 
                                ? data.violinCatDescription.column.categories[data.violinCatDescription.catIndex] 
                                : "undefined";
                            const axisName = thisPlot.orientation === DistributionPlot.HOR ? "y axis" : "x axis";
                            tooltip.append("div")
                                .html(`conditional on ${data.violinCatDescription.column.labelText()} = ${category} (${axisName} )`);
                        }
                        if (filtering & RegressionPlot.SUB_FILTER && thisPlot.column !== thisPlot.zColumn) {
                            if (thisPlot.zColumn) {
                                const category = (thisPlot.zColumn.categories) 
                                    ? thisPlot.zColumn.categories[dataIndex] 
                                    : "undefined";
                                const coloringHtml = `<span class='swatch' style='background:${thisPlot.fillColor(dataIndex, filtering)}'>&nbsp;</span>`;
                                if (data.violinCatDescription) {
                                    tooltip.append("div")
                                        .html(`and on ${thisPlot.zColumn.labelText()} = ${DistributionPlot.brIze(category)} (color ${coloringHtml}&nbsp;)`);
                                }
                                else {
                                    tooltip.append("div")
                                        .html(`conditional on ${thisPlot.zColumn.labelText()} = ${DistributionPlot.brIze(category)} (color ${coloringHtml}&nbsp;)`);
                                }
                            }
                            else {
                                tooltip.append("div").html("conditional on undefined = undefined");
                            }
                        }
                        if (filtering & RegressionPlot.CUT_FILTER) {
                            const filteredUncutData = data.filterData(thisPlot.spData.sampleData)
                            const filteredCutData = data.filterData(thisPlot.spData.cutData());
                            tooltip.append("div")
                                .html(`${filteredCutData.length} sample points (filtered points: ${filteredUncutData.length - filteredCutData.length})`);
                        }
                    
                    })
                    .on("mouseout", function(_event) {
                        if (thisPlot.mouseMode === SpConst.tooltipMouse.key) {
                            const dataIndex = densPath.nodes().indexOf(this);
                            d3.select(this).attr("fill", thisPlot.fillColor(dataIndex, filtering));
                            thisPlot.pdfDisplay(filtering, dataIndex, true);
                            d3.select(thisPlot.bindto + " .mspTooltip").style("display", "none");
                            }
                    });
            }
            else {
                densPath.style("pointer-events", "none");
            }
        }

        private tooltipLocation() {
            const mspDivNode = d3.select<HTMLElement, unknown>(this.bindto + " .mspDiv").node();
            const parentBounds = (mspDivNode === null) ? null : mspDivNode.getBoundingClientRect();
            const xParent = (parentBounds === null) ? 0 : parentBounds.x;

            const plotGroup = d3.select<HTMLElement, unknown>(this.bindto + " .mspGroup").node();
            const elementBounds = (plotGroup === null) ? null : plotGroup.getBoundingClientRect();
            const xRect = (elementBounds === null) ? 0 : elementBounds.x;
            const wRect = (elementBounds === null) ? 0 : elementBounds.width;

            return [xRect - xParent + wRect + 5, this.yPlot] as [number, number];
        }

        private pdfDisplay(
            filtering: Filtering,
            dataIndex: number,
            display: boolean
        ) {
            const mspGroup = d3.select(this.bindto + " .mspGroup");
            const cutClass = filtering & DistributionPlot.CUT_FILTER ? ".cut" : ".uncut";

            const pdfGroup = mspGroup.selectAll(`${cutClass} .pdfGroup`);
            const pdfPath = pdfGroup.selectAll<SVGPathElement, DistributionData>("path")
                .filter(function(_data, dataIndex2) {
                    return dataIndex2 !== dataIndex;
                });
                
            const subPdfGroup = mspGroup.selectAll(`${cutClass} .subPdfGroup`);
            const subPdfPath = subPdfGroup.selectAll<SVGPathElement, DistributionData>("path")
                .filter(function(_data, dataIndex2) {
                    return dataIndex2 !== dataIndex;
                });

            if (display) {
                pdfPath.style("display", null);
                subPdfPath.style("display", null);
            }
            else {
                pdfPath.style("display", "none");
                subPdfPath.style("display", "none");
            }
        }

        // eslint-disable-next-line max-lines-per-function
        private updateHorHistogram(
            distribGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>,
            filtering: Filtering
        ) {
            const thisPlot = this;

            const dataList = filtering & DistributionPlot.SUB_FILTER ? this.subDistribList : [this.mainDistrib];

            const cutClass = filtering & DistributionPlot.CUT_FILTER ? ".cut" : ".uncut";
            const histoClass = filtering & DistributionPlot.SUB_FILTER ? ".subHistoGroup" : ".histoGroup";
            const plotGroup = distribGroup.select(`.hor ${cutClass} ${histoClass}`);

            if (this.useHistogramRep() && this.plotVisibility(DistributionPlot.HISTO_REP, filtering)) {
                plotGroup.style("display", null);
            }
            else {
                plotGroup.style("display", "none");
                return;
            }

            const binsGroup = plotGroup.selectAll<SVGGElement, DistributionData>("g").data(dataList)
                .join(
                    enter => enter.append("g"),
                    update => update,
                    exit => exit.remove()
                );
            
            let baseLineList: number[] = [];
            // eslint-disable-next-line max-lines-per-function
            binsGroup.each(function(data, dataIndex) {
                let bins = filtering & DistributionPlot.CUT_FILTER ? data.cutBins : data.uncutBins;
                if (!bins) {
                    console.error("DistribtionPlot.update called but no histogram computed");
                    bins = [];
                }
                if (dataIndex === 0) {
                    baseLineList = bins.map(_bin => 0);
                }
                const histoScale = filtering & DistributionPlot.CUT_FILTER ? data.cutHistoScale : data.uncutHistoScale;

                const binsSelection = d3.select(this);
                binsSelection.selectAll("rect").remove();
                const binRect = binsSelection.selectAll("rect")
                    .data(bins).enter()
                    .append("rect")
                    .attr("fill", thisPlot.fillColor(dataIndex, filtering))
                    .attr("x", function(bin) { 
                        if (typeof bin.x0 === "undefined") {
                            console.error("bin.x0 is undefined");
                            return NaN;
                        }
                        const x = thisPlot.valuesScale(bin.x0);
                        return DistributionPlot.undef2Nan(x);
                    })
                    .attr("y", function(bin, binIndex) {
                        const y = histoScale(bin.length + baseLineList[binIndex]);
                        return DistributionPlot.undef2Nan(y);
                    })
                    .attr("width", function(bin) {
                        if (typeof bin.x0 === "undefined" || typeof bin.x1 === "undefined") {
                            console.error("bin.x0 or bin.x1 are undefined");
                            return NaN;
                        }
                        const x0 = DistributionPlot.undef2Nan(thisPlot.valuesScale(bin.x0));
                        const x1 = DistributionPlot.undef2Nan(thisPlot.valuesScale(bin.x1));
                        return x1 - x0;
                    })
                    .attr("height", function(bin) {
                        const y0 = DistributionPlot.undef2Nan(histoScale(0));
                        const y1 = DistributionPlot.undef2Nan(histoScale(bin.length));
                        return y0 - y1;
                    });

                thisPlot.histoMouse(binRect, filtering, data, dataIndex);

                bins.forEach((bin, binIndex) => { 
                    baseLineList[binIndex] += bin.length;
                });
            });
        }

        // eslint-disable-next-line max-lines-per-function
        private updateVerHistogram(
            distribGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>,
            filtering: Filtering
        ) {
            const thisPlot = this;

            const dataList = filtering & DistributionPlot.SUB_FILTER ? this.subDistribList : [this.mainDistrib];

            const cutClass = filtering & DistributionPlot.CUT_FILTER ? ".cut" : ".uncut";
            const histoClass = filtering & DistributionPlot.SUB_FILTER ? ".subHistoGroup" : ".histoGroup";
            const plotGroup = distribGroup.select(`.ver ${cutClass} ${histoClass}`);

            if (this.useHistogramRep() && this.plotVisibility(DistributionPlot.HISTO_REP, filtering)) {
                plotGroup.style("display", null);
            }
            else {
                plotGroup.style("display", "none");
                return;
            }

            const binsGroup = plotGroup.selectAll<SVGGElement, DistributionData>("g").data(dataList)
                .join(
                    enter => enter.append("g"),
                    update => update,
                    exit => exit.remove()
                );
            
            let baseLineList: number[] = [];
            // eslint-disable-next-line max-lines-per-function
            binsGroup.each(function(data, dataIndex) {
                let bins = filtering & DistributionPlot.CUT_FILTER ? data.cutBins : data.uncutBins;
                if (!bins) {
                    console.error("DistribtionPlot.update called but no histogram computed");
                    bins = [];
                }
                if (dataIndex === 0) {
                    baseLineList = bins.map(_bin => 0);
                }
                const histoScale = filtering & DistributionPlot.CUT_FILTER ? data.cutHistoScale : data.uncutHistoScale;

                const binsSelection = d3.select(this);
                binsSelection.selectAll("rect").remove();
                const binRect = binsSelection.selectAll("rect")
                    .data(bins).enter()
                    .append("rect")
                    .attr("fill", thisPlot.fillColor(dataIndex, filtering))
                    .attr("y", function(bin) { 
                        if (typeof bin.x0 === "undefined" || typeof bin.x1 === "undefined") {
                            console.error("bin.x0 or bin.x1 are undefined");
                            return NaN;
                        }
                        const y0 = DistributionPlot.undef2Nan(thisPlot.valuesScale(bin.x0));
                        const y1 = DistributionPlot.undef2Nan(thisPlot.valuesScale(bin.x1));
                        return Math.min(y0, y1);
                    })
                    .attr("x", function(_bin, binIndex) {
                        const x = histoScale(0 + baseLineList[binIndex]);
                        return DistributionPlot.undef2Nan(x);
                    })
                    .attr("height", function(bin) {
                        if (typeof bin.x0 === "undefined" || typeof bin.x1 === "undefined") {
                            console.error("bin.x0 or bin.x1 are undefined");
                            return NaN;
                        }
                        const y1 = DistributionPlot.undef2Nan(thisPlot.valuesScale(bin.x1));
                        const y0 = DistributionPlot.undef2Nan(thisPlot.valuesScale(bin.x0));
                        return Math.abs(y1 - y0);
                    })
                    .attr("width", function(bin) {
                        const x0 = DistributionPlot.undef2Nan(histoScale(0));
                        const x1 = DistributionPlot.undef2Nan(histoScale(bin.length));
                        return x1 - x0;
                    });

                thisPlot.histoMouse(binRect, filtering, data, dataIndex);

                bins.forEach((bin, binIndex) => {
                    baseLineList[binIndex] += bin.length;
                });
            });
        }

        private static undef2Nan(value: number | undefined) {
            return typeof value === "undefined" ? NaN : value;
        }

        // eslint-disable-next-line max-lines-per-function
        private histoMouse(
            binRect: d3.Selection<SVGRectElement, d3.Bin<number, number>, d3.BaseType, unknown>,
            filtering: Filtering,
            data: DistributionData,
            dataIndex: number
        ) {
            if (filtering & DistributionPlot.CUT_FILTER) {
                const thisPlot = this;

                binRect
                    // eslint-disable-next-line max-lines-per-function
                    .on("mouseover", function(_event, bin) {
                        if (thisPlot.mouseMode !== SpConst.tooltipMouse.key) {
                            return;
                        }
                        d3.select(this).attr("fill", thisPlot.fillColor(dataIndex, filtering, 3));
                
                        const x0 = (typeof bin.x0 === "undefined") ? "undefined" : ExpFormat.format(bin.x0);
                        const x1 = (typeof bin.x1 === "undefined") ? "undefined" : ExpFormat.format(bin.x1)
                
                        const tooltipLocation = thisPlot.tooltipLocation()
                
                        d3.select(thisPlot.bindto + " .mspTooltip").remove();
                        const mspDiv = d3.select(thisPlot.bindto + " .mspDiv");
                        const tooltip = mspDiv.append("div")
                            .attr("class", "mspTooltip")
                            .style("display", "block")
                            .style("left", tooltipLocation[0] + "px")
                            .style("top", tooltipLocation[1] + "px");
                        tooltip.append("div")
                            .attr("class", "title")
                            .html("Histogram");
                        if (thisPlot.column.categories) {
                            if (typeof bin.x0 !== "undefined" && typeof bin.x1 !== "undefined") {
                                const cat = thisPlot.column.categories[(bin.x0 + bin.x1) / 2];
                                tooltip.append("div")
                                    .html(`<span class="binColumn">bin for</span>: <span class="binColumnLabel">${thisPlot.column.labelText()}</span> = <span class="domainValue">${cat}</span>`);
                            }
                        }
                        else {
                            tooltip.append("div")
                                .html(`<span class="binColumn">bin for</span>: <span class="binColumnValue">${thisPlot.column.labelText()}</span> ∈ <span class="domainValue">[${x0}, ${x1}[</span> `);
                        }
                        if (data.violinCatDescription) {
                            const category = (data.violinCatDescription.column.categories) 
                                ? data.violinCatDescription.column.categories[data.violinCatDescription.catIndex] 
                                : "undefined";
                            const axisName = thisPlot.orientation === DistributionPlot.HOR ? "y axis" : "x axis";
                            tooltip.append("div")
                                .html(`where ${data.violinCatDescription.column.labelText()} = ${category} (${axisName})`);
                        }
                        if (filtering & RegressionPlot.SUB_FILTER && thisPlot.column !== thisPlot.zColumn) {
                            if (thisPlot.zColumn) {
                                const category = (thisPlot.zColumn.categories) 
                                    ? thisPlot.zColumn.categories[dataIndex] 
                                    : "undefined";
                                const coloringHtml = `<span class='swatch' style='background:${thisPlot.fillColor(dataIndex, filtering)}'>&nbsp;</span>`;
                                if (data.violinCatDescription) {
                                    tooltip.append("div")
                                        .html(`and ${thisPlot.zColumn.labelText()} is: ${DistributionPlot.brIze(category)} (color ${coloringHtml}&nbsp;)`);
                                }
                                else {
                                    tooltip.append("div")
                                        .html(`where ${thisPlot.zColumn.labelText()} is: ${DistributionPlot.brIze(category)} (color ${coloringHtml}&nbsp;)`);
                                }
                            }
                            else {
                                tooltip.append("div").html("where zaxis undefined = undefined");
                            }
                        }
                        const binIndex = binRect.nodes().indexOf(this);
                        const uncutBins = data.uncutBins;
                        const cutInfo = uncutBins 
                            ? `(${uncutBins[binIndex].length - bin.length} filtered points)` 
                            : "";
                        tooltip.append("div")
                            .html(`<span class="binLength">=> <span class="binLengthValue">${bin.length}</span> sample points</span> ${cutInfo}`);
                    })
                    .on("mouseout", function() {
                        if (thisPlot.mouseMode === SpConst.tooltipMouse.key) {
                            d3.select(this).attr("fill", thisPlot.fillColor(dataIndex, filtering));
                            d3.select(thisPlot.bindto + " .mspTooltip").style("display", "none");
                        }
                    });
            }
            else {
                binRect.style("pointer-events", "none");
            }
        }

        private static brIze(category: string | number) {
            const splittedCategory = category.toString().split(", ");
            if (splittedCategory.length > 1) {
                return "<br>" + splittedCategory.join(",<br>") + "<br>";
            }
            return splittedCategory[0];
        }

        private fillColor(dataIndex: number, filtering: Filtering, k?: number) {
            if (!(filtering & RegressionPlot.CUT_FILTER)) {
                return this.style.plotProperties.watermarkColor;
            }
            const color = (filtering & RegressionPlot.SUB_FILTER)
                ? this.subColorScale(dataIndex)
                : this.style.plotProperties.noCatColor;                
            const d3Color = d3.color(color);
            return d3Color ? d3Color.darker(k).toString() : color;
        }

        computePlot(
            zColumn: Column | null,
            violinCatDescription?: CatDescription
        ) {
            this.zColumn = zColumn;
            this.mainDistrib.computePlot(violinCatDescription);

            if (!zColumn || !zColumn.categories) {
                this.subDistribList = [];
            }
            else {
                this.subDistribList = zColumn.categories.map((_cat, i) => {
                    const zCatDescription = {column: zColumn, catIndex: i};
                    return new DistributionData(this, zCatDescription);
                });
            }
            this.subDistribList.forEach(data => {
                data.computePlot(violinCatDescription);

                // Adjust domain between sub and main histogram
                if (data.plot.useHistogramRep()) {
                    data.cutHistoScale.domain(this.mainDistrib.cutHistoScale.domain());
                    data.uncutHistoScale.domain(this.mainDistrib.uncutHistoScale.domain());
                }
            });

            return this;
        }

        distribScaleRange(range: number[]) {
            this.mainDistrib.distribScaleRange(range);
            this.subDistribList.forEach(data => data.distribScaleRange(range));

            return this;
        }

        valuesScaleRange(range: number[]) {
            this.valuesScale.range(range);

            return this;
        }

        private static equalsDomain(domain1: number[], domain2: number[]) {
            return domain1[0] === domain2[0] && domain1[1] === domain2[1];
        }
    }