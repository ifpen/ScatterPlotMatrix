import * as d3 from "d3";
import { Column } from "./column";
import { Filtering, RepType } from "./distributionPlot";
import { ExpFormat } from "./expFormat";
import { RegressionData, LinearRegression } from "./regressionData";
import { ScatterPlot } from "./scatterPlot";
import { SpConst, UpdateType, Row } from "./spConst";

    export class RegressionPlot {
        static readonly NO_FILTER: Filtering = 0;

        static readonly CUT_FILTER: Filtering = 1;

        static readonly SUB_FILTER: Filtering = 1 << 1;

        static readonly LINEAR_REP: RepType = 1;

        static readonly LOESS_REP: RepType = 1 << 1;

        scatterPlot: ScatterPlot;

        mainRegr: RegressionData;

        subRegrList: RegressionData[];

        subColorScale: d3.ScaleOrdinal<number, string>;

        constructor(scatterPlot: ScatterPlot) {
            this.scatterPlot = scatterPlot;

            this.mainRegr = new RegressionData(this);
            this.subRegrList = [];
            this.subColorScale = SpConst.CATEGORIAL_CS[this.scatterPlot.categoricalCsId];
        }

        generate(plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>) {
            const regrPlot = plotSelection.append("g").attr("class", "regressionPlots");

            const uncut = regrPlot.append("g").attr("class", "uncut");
            const cut = regrPlot.append("g").attr("class", "cut");
            
            // About linear regression
            cut.append("g").attr("class", "linearGroup");
            cut.append("g").attr("class", "subLinearGroup");

            uncut.append("g").attr("class", "linearGroup");
            uncut.append("g").attr("class", "subLinearGroup");

            // About loess regression
            cut.append("g").attr("class", "loessGroup");
            cut.append("g").attr("class", "subLoessGroup");

            uncut.append("g").attr("class", "loessGroup");
            uncut.append("g").attr("class", "subLoessGroup");

            return this;
        }

        useLinearRep() {
            return (this.scatterPlot.regressionType & RegressionPlot.LINEAR_REP) !== 0 
                && this.scatterPlot.xColumn.categories === null 
                && this.scatterPlot.yColumn.categories === null;
        }

        useLoessRep() {
            return (this.scatterPlot.regressionType & RegressionPlot.LOESS_REP) !== 0 
                && this.scatterPlot.xColumn.categories === null 
                && this.scatterPlot.yColumn.categories === null;
        }

        colorScale(colorScale: d3.ScaleOrdinal<number, string>) {
            this.subColorScale = colorScale;
            return this;
        }

        update(
            _updateType: UpdateType,
            regrGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>
        ) {
            this.updateLinearPlot(regrGroup, RegressionPlot.SUB_FILTER);
            this.updateLinearPlot(regrGroup, RegressionPlot.SUB_FILTER | RegressionPlot.CUT_FILTER);

            this.updateLinearPlot(regrGroup, RegressionPlot.CUT_FILTER);
            this.updateLinearPlot(regrGroup, RegressionPlot.NO_FILTER);

            this.updateLoessPlot(regrGroup, RegressionPlot.SUB_FILTER);
            this.updateLoessPlot(regrGroup, RegressionPlot.SUB_FILTER | RegressionPlot.CUT_FILTER);

            this.updateLoessPlot(regrGroup, RegressionPlot.CUT_FILTER);
            this.updateLoessPlot(regrGroup, RegressionPlot.NO_FILTER);
        }

        private plotVisibility(
            filtering: Filtering
        ) {
            // if plot is about data coming from cutoff
            if (filtering & RegressionPlot.CUT_FILTER) {
                // if plot is about data coming from sub data
                if (filtering & RegressionPlot.SUB_FILTER) {
                    // plot is visible if sub data are available
                    return this.subRegrList.length !== 0;
                }
                else {
                    return true;
                }
            }
            // if plot is not about data coming from cutoff
            else {
                return false;
            }
        }

        private updateLinearPlot(
            regrGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>,
            filtering: Filtering
        ) {
            const thisPlot = this;

            const dataList = filtering & RegressionPlot.SUB_FILTER ? this.subRegrList : [this.mainRegr];

            const cutClass = filtering & RegressionPlot.CUT_FILTER ? ".cut" : ".uncut";
            const linearClass = filtering & RegressionPlot.SUB_FILTER ? ".subLinearGroup" : ".linearGroup";
            const plotGroup = regrGroup.select(`${cutClass} ${linearClass}`);

            if (this.useLinearRep() && this.plotVisibility(filtering)) {
                plotGroup.style("display", null);
            }
            else {
                plotGroup.style("display", "none");
                return;
            }

            plotGroup.selectAll<SVGLineElement, RegressionData>("line").data(dataList)
                .join(
                    enter => enter.append("line"),
                    update => update,
                    exit => exit.remove()
                )
                .attr("stroke-width", this.scatterPlot.style.plotProperties.regression.strokeWidth)
                .attr("stroke", (_data, i) => this.strokeColor(i, filtering))
                .attr("fill", "none")
                .attr("x1", data => thisPlot.linearRegressionX1(data, filtering))
                .attr("x2", data => thisPlot.linearRegressionX2(data, filtering))
                .attr("y1", data => thisPlot.linearRegressionY1(data, filtering))
                .attr("y2", data => thisPlot.linearRegressionY2(data, filtering))
                .on("mouseover", function(_event, regressionData) {
                    const i = dataList.indexOf(regressionData);
                    thisPlot.mouseoverLinear(this, regressionData, i, filtering);
                })
                .on("mouseout", function(_event, regressionData) {
                    if (thisPlot.scatterPlot.mouseMode === SpConst.tooltipMouse.key) {
                        const i = dataList.indexOf(regressionData);
                        d3.select(thisPlot.scatterPlot.bindto + " .mspTooltip").style("display", "none");
                        d3.select(this).attr("stroke", () => thisPlot.strokeColor(i, filtering));
                    }
                });
        }

        private strokeColor(catIndex: number, filtering: Filtering, k?: number) {
            if (!(filtering & RegressionPlot.CUT_FILTER)) {
                return null;
            }
            const color = (filtering & RegressionPlot.SUB_FILTER)
                ? this.subColorScale(catIndex)
                : this.scatterPlot.style.plotProperties.noCatColor;
            const d3Color = d3.color(color);
            return d3Color ? d3Color.darker(k).toString() : color;
        }

        private linearRegressionX1(
            data: RegressionData,
            filtering: Filtering
        ) {
            const linearRegression = RegressionPlot.linearRegression(data, filtering);
            return this.xScale(linearRegression[0][0]);
        }

        private linearRegressionX2(
            data: RegressionData,
            filtering: Filtering
        ) {
            const linearRegression = RegressionPlot.linearRegression(data, filtering);
            return this.xScale(linearRegression[1][0]);
        }

        private linearRegressionY1(
            data: RegressionData,
            filtering: Filtering
        ) {
            const linearRegression = RegressionPlot.linearRegression(data, filtering);
            return this.yScale(linearRegression[0][1]);
        }

        private linearRegressionY2(
            data: RegressionData,
            filtering: Filtering
        ) {
            const linearRegression = RegressionPlot.linearRegression(data, filtering);
            return this.yScale(linearRegression[1][1]);
        }

        private mouseoverLinear(
            line: SVGLineElement,
            data: RegressionData,
            i: number,
            filtering: Filtering
        ) {
            if (this.scatterPlot.mouseMode !== SpConst.tooltipMouse.key) {
                return;
            }
            d3.select(line).attr("stroke", () => this.strokeColor(i, filtering, 2));

            const rSquared = (data.cutLinearRegression) 
                ? ExpFormat.format(data.cutLinearRegression.rSquared)
                : "Not computed"

            const tooltipLocation = this.tooltipLocation();
                
            d3.select(this.scatterPlot.bindto + " .mspTooltip").remove();
            const mspDiv = d3.select(this.scatterPlot.bindto + " .mspDiv")
            const tooltip = mspDiv.append("div")
                .attr("class", "mspTooltip")
                .style("display", "block")
                .style("left", tooltipLocation[0] + "px")
                .style("top", tooltipLocation[1] + "px");
            tooltip.append("div")
                .attr("class", "title")
                .html("Linear Regression");
            if (filtering & RegressionPlot.SUB_FILTER && this.scatterPlot.zColumn !== null) {
                const coloringHtml = `<span class='swatch' style='background:${this.strokeColor(i, filtering)}'>&nbsp;</span>`;
                const category = this.scatterPlot.zColumn.categories
                    ? this.scatterPlot.zColumn.categories[i]
                    : "undefined";
                tooltip.append("div")
                    .html(`where ${this.scatterPlot.zColumn.labelText()} is: ${RegressionPlot.brIze(category)} (color ${coloringHtml}&nbsp;)`);
            }
            if (filtering & RegressionPlot.CUT_FILTER) {
                const filteredUncutData = data.filterData(this.scatterPlot.spData.sampleData);
                const filteredCutData = data.filterData(this.scatterPlot.spData.cutData());
                tooltip.append("div")
                    .html(`${filteredCutData.length} sample points (${filteredUncutData.length - filteredCutData.length} filtered points)`);
            }
            tooltip.append("div")
                .html(`<span class="r2">=> r2</span>: <span class="r2Value">${rSquared}</span>`);
        }

        private static brIze(category: string | number) {
            const splittedCategory = category.toString().split(", ");
            if (splittedCategory.length > 1) {
                return "<br>" + splittedCategory.join(",<br>") + "<br>";
            }
            return splittedCategory[0];
        }

        private tooltipLocation() {
            const mspDivNode = d3.select<HTMLElement, unknown>(this.scatterPlot.bindto + " .mspDiv").node();
            const parentBounds = (mspDivNode === null) ? null : mspDivNode.getBoundingClientRect();
            const xParent = (parentBounds === null) ? 0 : parentBounds.x;

            const plotGroup = d3.select<HTMLElement, unknown>(this.scatterPlot.bindto + " .mspGroup").node();
            const elementBounds = (plotGroup === null) ? null : plotGroup.getBoundingClientRect();
            const xRect = (elementBounds === null) ? 0 : elementBounds.x;
            const wRect = (elementBounds === null) ? 0 : elementBounds.width;

            return [xRect - xParent + wRect + 5, this.scatterPlot.yPlot] as [number, number];
        }

        private updateLoessPlot(
            regrGroup: d3.Selection<SVGGElement, any, d3.BaseType, unknown>,
            filtering: Filtering
        ) {
            const thisPlot = this;

            const dataList = filtering & RegressionPlot.SUB_FILTER ? this.subRegrList : [this.mainRegr];

            const cutClass = filtering & RegressionPlot.CUT_FILTER ? ".cut" : ".uncut";
            const loessClass = filtering & RegressionPlot.SUB_FILTER ? ".subLoessGroup" : ".loessGroup";
            const plotGroup = regrGroup.select(`${cutClass} ${loessClass}`);

            if (this.useLoessRep() && this.plotVisibility(filtering)) {
                plotGroup.style("display", null);
            }
            else {
                plotGroup.style("display", "none");
                return;
            }

            plotGroup.selectAll<SVGPathElement, RegressionData>("path").data(dataList)
                .join(
                    enter => enter.append("path"),
                    update => update,
                    exit => exit.remove()
                )
                .attr("stroke-width", this.scatterPlot.style.plotProperties.regression.strokeWidth)
                .attr("stroke", (_data, i) => this.strokeColor(i, filtering))
                .attr("fill", "none")
                .attr("d", function(data: RegressionData) {
                    const loessRegression = RegressionPlot.loessRegression(data, filtering);
                    const lineGenerator = d3.line()
                        .curve(d3.curveBasis)
                        .x(d => thisPlot.xScale(d[0]))
                        .y(d => thisPlot.yScale(d[1]));
                    return lineGenerator(loessRegression);
                })
                .on("mouseover", function(_event, regressionData) {
                    const i = dataList.indexOf(regressionData);
                    thisPlot.mouseoverLoess(this, regressionData, i, filtering);
                })
                .on("mouseout", function(_event, regressionData) {
                    if (thisPlot.scatterPlot.mouseMode === SpConst.tooltipMouse.key) {
                        const i = dataList.indexOf(regressionData);
                        d3.select(thisPlot.scatterPlot.bindto + " .mspTooltip").style("display", "none");
                        d3.select(this).attr("stroke", () => thisPlot.strokeColor(i, filtering));
                    }
                });
        }

        private xScale(value: number) {
            const scaled = this.scatterPlot.xScale(value);
            return typeof scaled === "undefined" ? NaN : scaled;
        }

        private yScale(value: number) {
            const scaled = this.scatterPlot.yScale(value);
            return typeof scaled === "undefined" ? NaN : scaled;
        }

        private mouseoverLoess(
            path: SVGPathElement,
            data: RegressionData,
            i: number,
            filtering: Filtering
        ) {
            if (this.scatterPlot.mouseMode !== SpConst.tooltipMouse.key) {
                return;
            }
            d3.select(path).attr("stroke", () => this.strokeColor(i, filtering, 2));

            const tooltipLocation = this.tooltipLocation();
                
            d3.select(this.scatterPlot.bindto + " .mspTooltip").remove();
            const mspDiv = d3.select(this.scatterPlot.bindto + " .mspDiv")
            const tooltip = mspDiv.append("div")
                .attr("class", "mspTooltip")
                .style("display", "block")
                .style("left", tooltipLocation[0] + "px")
                .style("top", tooltipLocation[1] + "px");
            tooltip.append("div")
                .attr("class", "title")
                .html("Local Polynomial Regression");
            if (filtering & RegressionPlot.SUB_FILTER && this.scatterPlot.zColumn !== null) {
                const category = this.scatterPlot.zColumn.categories
                    ? this.scatterPlot.zColumn.categories[i]
                    : "undefined";
                const coloringHtml = `<span class='swatch' style='background:${this.strokeColor(i, filtering)}'>&nbsp;</span>`;
                tooltip.append("div")
                    .html(`where ${this.scatterPlot.zColumn.labelText()} is: ${RegressionPlot.brIze(category)} (color ${coloringHtml}&nbsp;)`);
            }
            if (filtering & RegressionPlot.CUT_FILTER) {
                const filteredUncutData = data.filterData(this.scatterPlot.spData.sampleData);
                const filteredCutData = data.filterData(this.scatterPlot.spData.cutData());
                tooltip.append("div")
                    .html(`${filteredCutData.length} sample points (${filteredUncutData.length - filteredCutData.length} filtered points)`);
            }
        }

        private static linearRegression(
            data: RegressionData,
            filtering: Filtering
        ) {
            let linearRegression = filtering & RegressionPlot.CUT_FILTER ? data.cutLinearRegression : data.uncutLinearRegression;
            if (!linearRegression) {
                console.error("RegressionPlot.update called but no linear regression computed");
                linearRegression = [[0,0]] as LinearRegression;
                linearRegression.rSquared = 0;
            }
            return linearRegression;
        }

        private static loessRegression(
            data: RegressionData,
            filtering: Filtering
        ) {
            let loessRegression = filtering & RegressionPlot.CUT_FILTER ? data.cutLoessRegression : data.uncutLoessRegression;
            if (!loessRegression) {
                console.error("RegressionPlot.update called but no loess regression computed");
                loessRegression = [[0,0]];
            }
            return loessRegression;
        }

        computePlot(zColumn: Column | null) {
            this.mainRegr.computePlot();

            if (!zColumn || !zColumn.categories) {
                this.subRegrList = [];
            }
            else {
                this.subRegrList = zColumn.categories.map((_cat, i) => { 
                    return new RegressionData(this, RegressionPlot.catFilter(zColumn, i));
                });
            }
            this.subRegrList.forEach(data => {
                data.computePlot();
            });

            return this;
        }

        private static catFilter(column: Column, catIndex: number) {
            return function(row: Row) {
                    return row[column.dim] === catIndex;
            };
        }

    }