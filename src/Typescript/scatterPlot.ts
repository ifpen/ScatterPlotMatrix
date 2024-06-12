import * as d3 from "d3";
import { Column } from "./column";
import { DistributionPlot } from "./distributionPlot";
import { MultiBrush } from "./multiBrush";
import { PointsPlot } from "./pointsPlot";
import { RegressionData } from "./regressionData";
import { RegressionPlot } from "./regressionPlot";
import { UpdateType, PlotConfig, SpConst, HlPointEvent, Row, XYCutoff, BrushSelection } from "./spConst";
import { SpData } from "./spData";
import { Style } from "./style";

    export class ScatterPlot {
        static readonly padding = { r: 10, t: 10 };
        static readonly DISTRIB_RATIO = 0.15;

        static readonly margin = { l: 60, r: 10, b: 50, t: 5 };

        static readonly cslRight = 30;

        static readonly cslLeft = 10;

        static readonly cslWidth = 20;

        static readonly cslTotalWidth = ScatterPlot.cslRight + ScatterPlot.cslLeft + ScatterPlot.cslWidth;

        static readonly INIT: UpdateType = 1;

        static readonly SHAPE: UpdateType = 1 << 1;

        static readonly PALETTE: UpdateType = 1 << 2;

        static readonly Z_AXIS: UpdateType = 1 << 3;

        static readonly RANGE: UpdateType = 1 << 4;

        static readonly DOMAIN: UpdateType = 1 << 5;

        bindto: string;

        spData: SpData;

        style: Style;

        index: number;

        xPlot = 0;

        yPlot = 0;

        width: number = 0;

        height: number = 0;

        xColumn: Column;

        yColumn: Column;

        zColumn: Column | null;

        row: number;

        col: number;

        regressionType: number;

        mouseMode: string;

        continuousCsId: string;

        categoricalCsId: string;

        distribVisibility: boolean;

        distribType: number;

        xScale = d3.scaleLinear();

        axisVisibility = { xTitle: true, xValues: true, yTitle: true, yValues: true };

        scatterXAxis = d3.axisBottom(this.xScale)
            .tickFormat(ScatterPlot.prototype.formatXValue.bind(this));

        yScale = d3.scaleLinear();

        scatterYAxis = d3.axisLeft(this.yScale)
            .tickFormat(ScatterPlot.prototype.formatYValue.bind(this));

        zScale = d3.scaleLinear();

        continuousCslAxis = d3.axisRight(this.zScale)
            .tickFormat(ScatterPlot.prototype.formatZValue.bind(this));

        contColorScale: d3.ScaleSequential<string>;

        catColorScale: d3.ScaleOrdinal<number, string>;

        // eslint-disable-next-line no-use-before-define
        zoomBrush: d3.BrushBehavior<ScatterPlot> | null = null;

        dblClickTimeout: number | null = null;

        regressionPlot: RegressionPlot | null = null;

        xDistribPlot: DistributionPlot | null = null;

        yDistribPlot: DistributionPlot | null = null;

        horViolinPlots: DistributionPlot[] = [];

        verViolinPlots: DistributionPlot[] = [];
        
        multiBrush: MultiBrush | null;

        pickingReady: boolean = false;
        
        constructor(spData: SpData, config: PlotConfig) {
            this.spData = spData;
            this.style = config.style;

            this.bindto = config.bindto;
            this.index = config.index;
            this.xColumn = spData.columns[spData.dimensions[0]];
            this.yColumn = spData.columns[spData.dimensions[0]];
            this.zColumn = null;
            this.row = config.row;
            this.col = config.col;
            this.regressionType = config.regressionType;
            this.mouseMode = config.mouseMode;
            this.continuousCsId = config.continuousCsId;
            this.categoricalCsId = config.categoricalCsId;
            this.distribVisibility = config.distribVisibility;
            this.distribType = config.distribType;
            this.axisVisibility = config.axisVisibility;
            
            this.multiBrush = null;
            this.contColorScale = d3.scaleSequential(SpConst.CONTINUOUS_CS[this.continuousCsId]);
            this.catColorScale = SpConst.CATEGORIAL_CS[this.categoricalCsId];
        }

        removePlot() {
            this.plotSelection().remove();
            d3.select(this.canvasSelector(true)).remove();
            d3.select(this.canvasSelector(false)).remove();
            this.spData.on(SpData.HL_POINT_EVENT + "." + this.index, null);
        }

        setXColumn(column: Column) {
            this.xColumn = column;
            this.xDistribPlot = null;
            this.horViolinPlots = [];
            this.verViolinPlots = [];
        }

        setYColumn(column: Column) {
            this.yColumn = column;
            this.yDistribPlot = null;
            this.horViolinPlots = [];
            this.verViolinPlots = [];
        }

        setZColumn(column: Column | null) {
            this.zColumn = column;
        }

        formatXValue(value: number) {
            return this.xColumn.formatedValue(value);
        }

        formatYValue(value: number) {
            return this.yColumn.formatedValue(value);
        }

        formatZValue(value: number) {
            return this.zColumn === null ? "No Z axis" : this.zColumn.formatedValue(value);
        }

        // eslint-disable-next-line max-lines-per-function
        draw(updateType: UpdateType) {
            const plotSelection = this.plotSelection();

            this.updateScales();

            if (updateType & ScatterPlot.INIT) {
                // Add Numbering to the plot
                const x = (this.width * this.distribRatio() + this.width - ScatterPlot.padding.r) / 2;
                const y = (this.height * (1 - this.distribRatio()) + ScatterPlot.padding.t) / 2;
                plotSelection.append("text")
                    .attr("class", "scatterNumber")
                    .attr("x", x)
                    .attr("y", y)
                    .attr("text-anchor", "middle")
                    .attr("dominant-baseline", "middle")
                    .text(this.index + 1);
            }

            this.drawXAxis(updateType, plotSelection);
            this.drawYAxis(updateType, plotSelection);
            this.drawJitterZones(updateType, plotSelection);

            if (updateType & ScatterPlot.INIT) {
                // Add a rect to listen mouse events for canvas 
                const xScaleRange = this.xScale.range();
                const yScaleRange = this.yScale.range();
                const spRect = plotSelection.select<SVGGElement>(".spArea")
                    .append("rect")
                    .attr("class", "spRect")
                    .attr("x", xScaleRange[0])
                    .attr("y", yScaleRange[1])
                    .attr("width", xScaleRange[1] - xScaleRange[0])
                    .attr("height", yScaleRange[0] - yScaleRange[1])
                    .attr("fill", "none")
                    .attr("pointer-events", "fill")
                    .on("mousemove", (event) => {
                        this.spData.dispatch.call(SpData.HL_GRAPH_EVENT, undefined, this);
                        this.canvasMousemove(d3.pointer(event));
                    })
                    .on("mouseout", (event) => {
                        this.canvasMouseout();
                        const coord = d3.pointer(event);
                        if (coord[0] < xScaleRange[0] || coord[0] > xScaleRange[1] 
                            || coord[1] < yScaleRange[1] || coord[0] > yScaleRange[0]) {
                                this.spData.dispatch.call(SpData.HL_GRAPH_EVENT, undefined, null);
                        }
                    })
                    .on("click", (event) => {
                        this.canvasClick(d3.pointer(event));
                    });

                // Compute 'xPlot' and 'yPlot' (useful for canvas)
                const mspDivNode = d3.select<HTMLElement, unknown>(this.bindto + " .mspDiv").node();
                const parentBounds = (mspDivNode === null) ? null : mspDivNode.getBoundingClientRect();
                const xParent = (parentBounds === null) ? 0 : parentBounds.x;
                const yParent = (parentBounds === null) ? 0 : parentBounds.y;

                const spRectNode = spRect.node();
                const spRectBounds = (spRectNode === null) ? null : spRectNode.getBoundingClientRect();
                const xSpRect = (spRectBounds === null) ? 0 : spRectBounds.x;
                const ySpRect = (spRectBounds === null) ? 0 : spRectBounds.y;

                this.xPlot = xSpRect - xParent;
                this.yPlot = ySpRect - yParent;

                // React to 'HL_POINT_EVENT' to highlight the point which is hovered by mouse
                const thisPlot = this;
                this.spData.on(SpData.HL_POINT_EVENT + "." + this.index, function(hlEvent) {
                    if (thisPlot.plotSelection().size() !== 0) {
                        thisPlot.hlPoint(thisPlot.plotSelection(), hlEvent as HlPointEvent);
                    }
                });
                
                // Add 'foreignObject' to use a 'drawing' canvas inside svg
                plotSelection.select<SVGGElement>(".spArea")
                    .append("foreignObject")
                    .style("pointer-events", "none")
                    .attr("class", "canvasGroup" + this.index + " drawing")
                    .attr("x", xScaleRange[0])
                    .attr("y", yScaleRange[1])
                    .attr("width", xScaleRange[1] - xScaleRange[0])
                    .attr("height", yScaleRange[0] - yScaleRange[1])
                    .append("xhtml:div")

                // Add 'foreignObject' to use a 'picking' canvas inside svg
                plotSelection.select<SVGGElement>(".spArea")
                    .append("foreignObject")
                    .style("pointer-events", "none")
                    .attr("class", "canvasGroup" + this.index + " picking")
                    .attr("x", xScaleRange[0])
                    .attr("y", yScaleRange[1])
                    .attr("width", xScaleRange[1] - xScaleRange[0])
                    .attr("height", yScaleRange[0] - yScaleRange[1])
                    .append("xhtml:div")
            }

            this.drawRegressionPlots(updateType, plotSelection);
            this.drawDistribPlots(updateType, plotSelection);
            this.drawVerViolinPlots(updateType, plotSelection);
            this.drawHorViolinPlots(updateType, plotSelection);
            this.drawCsl(updateType, plotSelection);

            this.drawBrush(updateType, plotSelection);

            this.drawCanvas(false);
        }

        private hlPoint(
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>,
            hlEvent: HlPointEvent
        ) {
            const i = hlEvent.pointIndex;
            const cx = i === null ? 0 : this.cx(this.spData.sampleData[i], i);
            const cy = i === null ? 0 : this.cy(this.spData.sampleData[i], i);
            const color = i === null ? "black" : this.pointColor(this.spData.sampleData[i]);
            const spArea = plotSelection.select<SVGGElement>(".spArea");
            spArea.selectAll<SVGLineElement, RegressionData>(".hlPoint").data(["hlPoint"])
                .join(
                    enter => enter.append("circle")
                        .attr("class", "hlPoint")
                        .style("pointer-events", "none"),
                    update => update,
                    exit => exit.remove()
                )
                .attr("fill", color)
                .attr("cx", cx)
                .attr("cy", cy)
                .attr("r", 2 * this.style.plotProperties.point.radius)
                .attr("display", i === null ? "none" : "block");
        }

        cx(row: Row, i: number) {
            const cx = (this.xColumn.categories === null)
                ? this.xScale(row[this.xColumn.dim])
                : this.xScale(row[this.xColumn.dim] + this.spData.jitterXValues[i]);

            return typeof cx === "undefined" ? NaN : cx;
        }

        cy(row: Row, i: number) {
            const cy = (this.yColumn.categories === null)
                ? this.yScale(row[this.yColumn.dim])
                : this.yScale(row[this.yColumn.dim] + this.spData.jitterYValues[i]);
            return typeof cy === "undefined" ? NaN : cy;
        }

        pointColor(row: Row) {
            if (this.zColumn !== null) {
                const pointColor = (this.zColumn.categories === null)
                    ? this.contColorScale(row[this.zColumn.dim])
                    : this.catColorScale(row[this.zColumn.dim]);

                if (typeof pointColor !== "undefined") {
                    return pointColor
                }
            }
            return this.style.plotProperties.noCatColor;
        }

        hlGraph(highlight: boolean) {
            const plotSelection = this.plotSelection();
            plotSelection.select(".spRect")
                .classed("hlGraph", highlight);
        }

        plotSelection(plotSelection?: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>) {
            if (plotSelection) {
                return plotSelection;
            }
            const thisPlot = this;

            const mspGroup = d3.select(this.bindto + " .mspGroup");
            return mspGroup.selectAll<SVGGElement, ScatterPlot>(".scatterPlot")
                .filter(function (plot) {
                    return plot.row === thisPlot.row && plot.col === thisPlot.col;
                });
        }

        drawRegressionPlots(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            const spArea = plotSelection.select<SVGGElement>(".spArea");
            
            if (updateType & ScatterPlot.INIT || !this.regressionPlot) {
                this.regressionPlot = new RegressionPlot(this);
                this.regressionPlot.generate(spArea);
            }
            if (updateType & (ScatterPlot.INIT | ScatterPlot.SHAPE | ScatterPlot.RANGE | ScatterPlot.DOMAIN | ScatterPlot.Z_AXIS)) {
                this.regressionPlot.computePlot(this.zColumn);
            }
            if (updateType & (ScatterPlot.INIT | ScatterPlot.PALETTE)) {
                this.regressionPlot.colorScale(this.catColorScale);
            }
            this.regressionPlot.update(updateType, spArea);
        }

        // eslint-disable-next-line max-lines-per-function
        drawDistribPlots(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            if (!this.distribVisibility) {
                return;
            }
            const distribGroup = plotSelection.select<SVGGElement>(".distribGroup");
            
            // Horizontal Distrib Plot
            if (updateType & ScatterPlot.INIT || !this.xDistribPlot) {
                this.xDistribPlot = new DistributionPlot(
                    this.spData, 
                    this.xColumn, {
                        bindto: this.bindto,
                        orientation: DistributionPlot.HOR,
                        mouseMode: this.mouseMode,
                        categoricalCsId: this.categoricalCsId,
                        distribType: this.distribType,
                        style: this.style
                    }, 
                    this.index, 
                    this.xPlot, 
                    this.yPlot
                );
                this.xDistribPlot.generate(distribGroup, `${this.bindto}-x-clip`);
            }
            if (updateType & (ScatterPlot.INIT | ScatterPlot.SHAPE | ScatterPlot.RANGE | ScatterPlot.DOMAIN | ScatterPlot.Z_AXIS)) {
                const xDistribPlotRange = [this.height, this.height * (1 - this.distribRatio() * 0.8)];
                this.xDistribPlot
                    .valuesScaleRange(this.xScale.range())
                    .computePlot(this.zColumn)
                    .distribScaleRange(xDistribPlotRange);
            }
            if (updateType & (ScatterPlot.INIT | ScatterPlot.PALETTE)) {
                this.xDistribPlot.colorScale(this.catColorScale);
            }
            this.xDistribPlot.update(updateType, distribGroup);

            // Vertical Distrib Plot
            if (updateType & ScatterPlot.INIT || !this.yDistribPlot) {
                this.yDistribPlot = new DistributionPlot(
                    this.spData, 
                    this.yColumn, {
                        bindto: this.bindto,
                        orientation: DistributionPlot.VER,
                        mouseMode: this.mouseMode,
                        categoricalCsId: this.categoricalCsId,
                        distribType: this.distribType,
                        style: this.style
                    },
                    this.index, 
                    this.xPlot, 
                    this.yPlot
                );
                this.yDistribPlot.generate(distribGroup, `${this.bindto}-y-clip`);
            }
            if (updateType & (ScatterPlot.INIT | ScatterPlot.SHAPE | ScatterPlot.RANGE | ScatterPlot.DOMAIN | ScatterPlot.Z_AXIS)) {
                const yDistribPlotRange = [0, this.width * this.distribRatio() * 0.8];
                this.yDistribPlot
                    .valuesScaleRange(this.yScale.range())
                    .computePlot(this.zColumn)
                    .distribScaleRange(yDistribPlotRange);
            }
            if (updateType & (ScatterPlot.INIT | ScatterPlot.PALETTE)) {
                this.yDistribPlot.colorScale(this.catColorScale);
            }
            this.yDistribPlot.update(updateType, distribGroup);
        }

        private distribRatio() {
            return this.distribVisibility
                ? ScatterPlot.DISTRIB_RATIO
                : 0;
        }

        drawVerViolinPlots(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            const thisPlot = this;

            const spArea = plotSelection.select<SVGGElement>(".spArea");
            
            const xCategories = this.xColumn.categories ? this.xColumn.categories : [];
            if (updateType & ScatterPlot.INIT || this.verViolinPlots.length === 0) {
                this.verViolinPlots = xCategories.map(_cat => new DistributionPlot(
                    this.spData, 
                    this.yColumn, {
                        bindto: this.bindto,
                        orientation: DistributionPlot.VER,
                        mouseMode: this.mouseMode,
                        categoricalCsId: this.categoricalCsId,
                        distribType: this.distribType,
                        style: this.style
                    },
                    this.index, 
                    this.xPlot, 
                    this.yPlot
                ));
            }

            spArea.selectAll<SVGGElement, DistributionPlot>(".ver.violinGroup").data(this.verViolinPlots)
                .join(
                    enter => enter.append("g")
                        .attr("class", "ver violinGroup")
                        .each(function(violinPlot) {
                            violinPlot.generate(d3.select(this));
                        }),
                    update => update,
                    exit => exit.remove()
                )
                .each(function(violinPlot, i) {
                    if (updateType & (ScatterPlot.INIT | ScatterPlot.SHAPE | ScatterPlot.RANGE | ScatterPlot.DOMAIN | ScatterPlot.Z_AXIS)) {
                        const violinRange = ScatterPlot.verViolinRange(thisPlot.xScale, i, xCategories.length);
                        violinPlot
                            .valuesScaleRange(thisPlot.yScale.range())
                            .computePlot(thisPlot.zColumn, {column: thisPlot.xColumn, catIndex: i})
                            .distribScaleRange(violinRange);
                    }
                    if (updateType & (ScatterPlot.INIT | ScatterPlot.PALETTE | ScatterPlot.Z_AXIS)) {
                        violinPlot.colorScale(thisPlot.catColorScale);
                    }
                    violinPlot.update(updateType, d3.select(this));
                });
        }

        drawHorViolinPlots(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            const thisPlot = this;

            const spArea = plotSelection.select<SVGGElement>(".spArea");
            
            const yCategories = this.yColumn.categories ? this.yColumn.categories : [];
            if (updateType & ScatterPlot.INIT || this.horViolinPlots.length === 0) {
                this.horViolinPlots = yCategories.map(_cat => new DistributionPlot(
                    this.spData, 
                    this.xColumn, {
                        bindto: this.bindto,
                        orientation: DistributionPlot.HOR,
                        mouseMode: this.mouseMode,
                        categoricalCsId: this.categoricalCsId,
                        distribType: this.distribType,
                        style: this.style
                    },
                    this.index, 
                    this.xPlot, 
                    this.yPlot
                ));
            }

            spArea.selectAll<SVGGElement, ScatterPlot>(".hor.violinGroup").data(this.horViolinPlots)
                .join(
                    enter => enter.append("g")
                        .attr("class", "hor violinGroup")
                        .each(function(violinPlot) {
                            violinPlot.generate(d3.select(this));
                        }),
                    update => update,
                    exit => exit.remove()
                )
                .each(function(violinPlot, i) {
                    if (updateType & (ScatterPlot.INIT | ScatterPlot.SHAPE | ScatterPlot.RANGE | ScatterPlot.DOMAIN | ScatterPlot.Z_AXIS)) {
                        const violinRange = ScatterPlot.horViolinRange(thisPlot.yScale, i, yCategories.length);
                        violinPlot
                            .valuesScaleRange(thisPlot.xScale.range())
                            .computePlot(thisPlot.zColumn, {column: thisPlot.yColumn, catIndex: i})
                            .distribScaleRange(violinRange);
                    }
                    if (updateType & (ScatterPlot.INIT | ScatterPlot.PALETTE | ScatterPlot.Z_AXIS)) {
                        violinPlot.colorScale(thisPlot.catColorScale);
                    }
                    violinPlot.update(updateType, d3.select(this));
                });
        }

        private updateScales() {
            this.updateXScale();
            this.updateYScale();
            this.updateZScale();
        }

        private updateXScale() {
            this.xScale
                .range([this.width * this.distribRatio(), this.width - ScatterPlot.padding.r])
                .domain(this.xColumn.domain());

            if (this.xColumn.categories === null) {
                this.xScale.nice();
            }

            const xTickSize = -this.height + ScatterPlot.padding.t;
            this.scatterXAxis.scale(this.xScale)
                .ticks(this.xColumn.axisTicks())
                .tickSize(xTickSize);
        }

        private updateYScale() {
            this.yScale
                .range([this.height * (1 - this.distribRatio()), ScatterPlot.padding.t])
                .domain(this.yColumn.domain());

            if (this.yColumn.categories === null) {
                this.yScale.nice();
            }

            const yTickSize = -this.width + ScatterPlot.padding.r;
            this.scatterYAxis.scale(this.yScale)
                .ticks(this.yColumn.axisTicks())
                .tickSize(yTickSize);
        }

        private updateZScale() {
            const zColumn = this.zColumn;
            if (zColumn === null) {
                return;
            }

            this.zScale
                .range([this.height * (1 - this.distribRatio()) - ScatterPlot.padding.t, 0])
                .domain(zColumn.domain());

            if (zColumn.categories === null) {
                this.zScale.nice();

                const [zMin, zMax] = zColumn.domain();
                this.contColorScale = d3.scaleSequential(SpConst.CONTINUOUS_CS[this.continuousCsId])
                    .domain([zMin, zMax]);

                this.continuousCslAxis.scale(this.zScale)
                    .ticks(zColumn.axisTicks());
            }
            else {
                const zMax = zColumn.domain()[1];
                this.catColorScale = SpConst.CATEGORIAL_CS[this.categoricalCsId]
                    .domain(d3.range(zMax));
            }
        }

        private drawCsl(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            if (updateType & ScatterPlot.INIT) {
                plotSelection.append("g")
                    .attr("class", "cslGroup");
            }
            else {
                plotSelection.select(".cslGroup > g").remove();
            }
            plotSelection.select(".cslGroup").style("visibility", this.zColumn === null ? "hidden" : "visible");

            const zColumn = this.zColumn;
            if (zColumn === null) {
                return;
            }

            if (updateType & (ScatterPlot.INIT | ScatterPlot.PALETTE | ScatterPlot.Z_AXIS | ScatterPlot.RANGE | ScatterPlot.DOMAIN)) {
                if (zColumn.categories === null) {
                    this.drawContinuousCsl(plotSelection);
                }
                else {
                    this.drawCategoricalCsl(plotSelection);
                }

                // Set Color Scale Legend position
                plotSelection.select(".cslGroup").attr("transform", "translate(" + (this.width + ScatterPlot.cslLeft) + ", " + ScatterPlot.padding.t + ")");

                // Set title of Color Scale Legend
                ScatterPlot.tspanColumnTitleBT(plotSelection.select(".cslTitle"), zColumn);
            }
        }

        public static tspanColumnTitleBT(
            textSelection: d3.Selection<SVGTextElement, any, d3.BaseType, unknown>,
            column: Column
        ) {
            const labels = column.label.split("<br>");
            textSelection.text(labels[labels.length - 1]);
            for (let i = 1; i < labels.length; i++) {
                textSelection.append("tspan")
                    .attr("x", 0)
                    .attr("dy","-1em")
                    .text(labels[labels.length - 1 - i]);
            }
        }

        public static tspanColumnTitleTB(
            textSelection: d3.Selection<SVGTextElement, any, d3.BaseType, unknown>,
            column: Column
        ) {
            const labels = column.label.split("<br>");
            textSelection.text(labels[0]);
            for (let i = 1; i < labels.length; i++) {
                textSelection.append("tspan")
                    .attr("x", 0)
                    .attr("dy","1em")
                    .text(labels[i]);
            }
        }

        private drawContinuousCsl(
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            const thisPlot = this;

            const cslGroup = plotSelection.select(".cslGroup");

            const continuousCslGroup = cslGroup.append("g").attr("class", "continuous");
            const colorScaleBars = continuousCslGroup.append("g").attr("class", "colorScaleBars");
            const csHeight = thisPlot.zScale.range()[0] - thisPlot.zScale.range()[1];
            colorScaleBars.selectAll(".colorScaleBar")
                .data(d3.range(csHeight))
                .enter().append("rect")
                .attr("class", "colorScaleBar")
                .attr("y", function(_d: number, i: number) {
                    return i;
                })
                .attr("width", ScatterPlot.cslWidth)
                .attr("height", 1)
                .style("fill", function(pixel: number) {
                    const fill = thisPlot.contColorScale(
                        thisPlot.zScale.invert(pixel)
                    );
                    return typeof fill === "undefined" ? "black" : fill;
                });

            continuousCslGroup.append("rect")
                .attr("class", "continuousCslRect")
                .attr("width", ScatterPlot.cslWidth)
                .attr("height", csHeight);

            continuousCslGroup.append("g")
                .attr("class", "continuousCslAxis")
                .attr("transform", "translate(" + ScatterPlot.cslWidth + ", 0)")
                .call(this.continuousCslAxis);

            continuousCslGroup.append("text")
                .attr("class", "cslTitle")
                .attr("x", 0)
                .attr("y", -7);
        }

        private drawCategoricalCsl(
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            const zColumn = this.zColumn;
            if (zColumn === null || !zColumn.categories) {
                console.error("'drawCategoricalCsl' called, but Z column is not categorial");
                return;
            }

            const thisPlot = this;

            const cslGroup = plotSelection.select(".cslGroup");

            const catGroupHeight = 15;
            const yCatGroup = 0.5 * (this.height - zColumn.categories.length * catGroupHeight);
            const categorialCslGroup = cslGroup.append("g")
                .attr("transform", `translate(0,${yCatGroup < 0 ? 0 : yCatGroup})`);
            categorialCslGroup.append("text")
                .attr("class", "cslTitle")
                .attr("x", 0)
                .attr("y", -7);
            const categoryGroup = categorialCslGroup.selectAll(".categoryGroup")
                .data(zColumn.categories)
                .enter().append("g")
                .attr("class", "categoryGroup")
                .attr("transform", (_cat, i) => `translate(0,${i * catGroupHeight})`);
            categoryGroup.append("rect")
                .attr("width", 10)
                .attr("height", 10)
                .style("fill", function (_cat, i) { return thisPlot.catColorScale(i); })
            categoryGroup.append("text")
                .attr("x", 15)
                .attr("y", 5)
                .attr("dy", "0.35em")
                .text(function (cat) { return cat; });
        }

        private drawXAxis(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            if (updateType & (ScatterPlot.INIT | ScatterPlot.RANGE | ScatterPlot.DOMAIN | ScatterPlot.SHAPE)) {
                const axesGroup = plotSelection.select(".axesGroup");

                if (updateType & ScatterPlot.INIT) {
                    axesGroup.append("g")
                        .attr("class", "x axis")
                        .attr("transform", "translate(0," + this.height + ")");

                    if (this.axisVisibility.xTitle) {
                        const x = (this.width * this.distribRatio() + this.width - ScatterPlot.padding.r) / 2;
                        const y = this.height + ScatterPlot.margin.b - 5;
                        axesGroup.append("text")
                            .attr("class", "x scatterlabel")
                            .attr("x", x)
                            .attr("y", y)
                            .attr("text-anchor", "middle")
                            .attr("dominant-baseline", "middle");
                    }
                }

                axesGroup.select<SVGGElement>(".x.axis").call(this.scatterXAxis)
                    .selectAll(".tick text")
                    .attr("transform", "rotate(45)")
                    .style("text-anchor", "start")
                    .attr("display", this.axisVisibility.xValues ? "block" : "none");
                if (this.axisVisibility.xTitle) {
                    axesGroup.select(".x.scatterlabel")
                        .text(this.xColumn.labelText())
                        .classed("input", this.xColumn.isInput())
                        .classed("output", this.xColumn.isOutput());
                    }
            }
        }

        private drawYAxis(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            if (updateType & (ScatterPlot.INIT | ScatterPlot.RANGE | ScatterPlot.DOMAIN | ScatterPlot.SHAPE)) {
                const axesGroup = plotSelection.select(".axesGroup");

                if (updateType & ScatterPlot.INIT) {
                    axesGroup.append("g")
                        .attr("class", "y axis");

                    if (this.axisVisibility.yTitle) {
                        const x = -ScatterPlot.margin.l * 0.7;
                        const y = (this.height * (1 - this.distribRatio()) + ScatterPlot.padding.t) / 2;
                        axesGroup.append("text")
                            .attr("class", "y scatterlabel")
                            .attr("transform", "translate(" + x + "," + y + ")rotate(270)")
                            .attr("dominant-baseline", "baseline")
                            .attr("text-anchor", "middle");
                    }
                }

                axesGroup.select<SVGGElement>(".y.axis").call(this.scatterYAxis)
                    .selectAll(".tick text")
                    .attr("display", this.axisVisibility.yValues ? "block" : "none");
                if (this.axisVisibility.yTitle) {
                    axesGroup.select(".y.scatterlabel")
                        .text(this.yColumn.labelText())
                        .classed("input", this.yColumn.isInput())
                        .classed("output", this.yColumn.isOutput());
                }
            }
        }

        // eslint-disable-next-line max-lines-per-function
        private drawJitterZones(
            _updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            const thisPlot = this;

            const spArea = plotSelection.select(".spArea");
            
            const xZoneRange = this.xColumn.categories
                ? this.xColumn.categories
                    .map((_cat, i) => [thisPlot.xScale(i - 0.5 / SpConst.CAT_RATIO), thisPlot.xScale(i + 0.5 / SpConst.CAT_RATIO)]
                    .map(ScatterPlot.undef2Nan))
                : [thisPlot.xScale.range()];
            const yZoneRange = this.yColumn.categories
                ? this.yColumn.categories
                    .map((_cat, i) => [thisPlot.yScale(i - 0.5 / SpConst.CAT_RATIO), thisPlot.yScale(i + 0.5 / SpConst.CAT_RATIO)]
                    .map(ScatterPlot.undef2Nan))
                : [thisPlot.yScale.range()];

            const jitterZonesIndexes: number[][] = [];
            for (let i = 0; i < xZoneRange.length; i++) {
                for (let j = 0; j < yZoneRange.length; j++) {
                    jitterZonesIndexes.push([i, j]);
                }
            }

            spArea.selectAll<SVGRectElement, number>(".jitterZone").data(d3.range(jitterZonesIndexes.length))
                .join(
                    enter => enter.append("rect")
                        .attr("class", "jitterZone"),
                    update => update,
                    exit => exit.remove()
                )
                .attr("x", function(zoneIndex) {
                    const index = jitterZonesIndexes[zoneIndex][0];
                    return Math.min(xZoneRange[index][0], xZoneRange[index][1]);
                })
                .attr("y", function(zoneIndex) {
                    const index = jitterZonesIndexes[zoneIndex][1];
                    return Math.min(yZoneRange[index][0], yZoneRange[index][1]);
                })
                .attr("width", function(zoneIndex) {
                    const index = jitterZonesIndexes[zoneIndex][0];
                    return Math.abs(xZoneRange[index][1] - xZoneRange[index][0]);
                })
                .attr("height", function(zoneIndex) {
                    const index = jitterZonesIndexes[zoneIndex][1];
                    return Math.abs(yZoneRange[index][1] - yZoneRange[index][0]);
                });
        }

        setContCutoff(brushSelections: BrushSelection[]) {
            const xyCutoffs = brushSelections
                .map(brushSelection => [
                    [brushSelection[0][0], brushSelection[1][0]].map(this.xScale.invert).sort((a, b) => a - b),
                    [brushSelection[0][1], brushSelection[1][1]].map(this.yScale.invert).sort((a, b) => a - b)
                ]) as XYCutoff[];

            if (xyCutoffs === null || xyCutoffs.length === 0) {
                this.spData.setXYCutoffs(this.xColumn.dim, this.yColumn.dim, null);
            } else {
                this.spData.setXYCutoffs(this.xColumn.dim, this.yColumn.dim, xyCutoffs);
            }

            this.spData.dispatchRowFilterEvent();
        }

        fixBrush() {
            const plotSelection = this.plotSelection();

            const multiBrushGroup = d3.select(this.bindto + " ." + MultiBrush.multiBrushClass(this.index))
            if (this.mouseMode === SpConst.filterMouse.key) {
                multiBrushGroup.selectAll(".selection").style("display", null);
                multiBrushGroup.selectAll(".handle").style("display", null);
                multiBrushGroup.selectAll(".overlay").style("pointer-events", "all");
            }
            else {
                multiBrushGroup.selectAll(".selection").style("display", "none");
                multiBrushGroup.selectAll(".handle").style("display", "none");
                multiBrushGroup.selectAll(".overlay").style("pointer-events", "auto");
            }

            const zoomBrushGroup = d3.select(this.bindto + " ." + this.zoomBrushClass())
            if (this.mouseMode === SpConst.zoomMouse.key) {
                zoomBrushGroup.selectAll(".selection").style("display", null);
                zoomBrushGroup.selectAll(".handle").style("display", null);
                zoomBrushGroup.selectAll(".overlay").style("pointer-events", "all");
            }
            else {
                zoomBrushGroup.selectAll(".selection").style("display", "none");
                zoomBrushGroup.selectAll(".handle").style("display", "none");
                zoomBrushGroup.selectAll(".overlay").style("pointer-events", "auto");
            }

            if (this.mouseMode === SpConst.filterMouse.key) {
                this.drawBrush(ScatterPlot.RANGE, plotSelection);
            }
        }

        private drawBrush(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            const thisPlot = this;

            if (updateType & ScatterPlot.INIT) {
                plotSelection.select<SVGGElement>(".spArea").append("g")
                    .attr("class", function() {
                        return MultiBrush.multiBrushClass(thisPlot.index);
                    })
                plotSelection.select<SVGGElement>(".spArea").append("g")
                    .attr("class", function() {
                        return thisPlot.zoomBrushClass();
                    })

                this.initZoomBrush();
            }

            if (thisPlot.mouseMode === SpConst.filterMouse.key) {
                if (
                    this.multiBrush === null ||
                    d3.select(this.bindto).select("." + MultiBrush.multiBrushClass(this.index))
                        .selectAll(".brush")
                        .size() === 0
                ) {
                    this.multiBrush = new MultiBrush(this);
                }
                this.multiBrush.initFrom(this.spData.getRowFilter(this.xColumn.dim, this.yColumn.dim).xyCutoffs);
            }
        }

        private initZoomBrush() {
            const thisPlot = this;

            this.zoomBrush = d3.brush<ScatterPlot>()
                // At the end of a brush gesture (such as on mouseup), apply zoom action if 'mouseMode' is 'zoom'
                .on("end", (event) => { 
                    const brushZone = event.selection;
                    thisPlot.applyZoom(brushZone);
                });

            // Set brushable area
            const xExtent = [
                thisPlot.xScale.range()[0],
                thisPlot.yScale.range()[1]
            ] as [number, number];
            const yExtent = [
                thisPlot.xScale.range()[1],
                thisPlot.yScale.range()[0]
            ] as [number, number];

            this.zoomBrush.extent([xExtent, yExtent]);
            
            // Create the SVG elements necessary to display the brush selection and to receive input events for interaction
            d3.select<SVGGElement, any>(this.bindto + " ." + this.zoomBrushClass()).call(this.zoomBrush);
        }

        // eslint-disable-next-line max-lines-per-function
        private applyZoom(brushZone: [[number, number], [number, number]] | null) {
            if (!this.zoomBrush) {
                return;
            }
            const thisPlot = this;

            // zoom on selected zone, or unzoom when a double-click is detected
            if (!brushZone && !this.dblClickTimeout) {
                this.dblClickTimeout = setTimeout(function () { 
                    thisPlot.dblClickTimeout = null; 
                }, SpConst.dblClickDelay);
                return;
            }
            const plotSelection = this.plotSelection();

            if (brushZone) {
                this.xScale.domain([brushZone[0][0], brushZone[1][0]].map(this.xScale.invert));
                this.yScale.domain([brushZone[1][1], brushZone[0][1]].map(this.yScale.invert));

                // Remove the brush selection
                d3.select<SVGGElement, any>(this.bindto + " ." + this.zoomBrushClass()).call(this.zoomBrush.clear);
            } else {
                this.xScale.domain(this.xColumn.domain());
                this.yScale.domain(this.yColumn.domain());
            }
            if (this.xColumn.categories === null) {
                this.xScale.nice();
            }
            if (this.yColumn.categories === null) {
                this.yScale.nice();
            }

            // Zoom for axes
            this.drawXAxis(ScatterPlot.DOMAIN, plotSelection);
            this.drawYAxis(ScatterPlot.DOMAIN, plotSelection);

            // Zoom for jitter zone
            this.drawJitterZones(ScatterPlot.DOMAIN, plotSelection);

            // Zoom for brush
            this.drawBrush(ScatterPlot.DOMAIN, plotSelection);

            // Zoom for regression plot
            if (this.regressionPlot) {
                this.regressionPlot.update(ScatterPlot.DOMAIN, plotSelection);
            }

            this.drawCanvas(false);

            // Zoom for distribution plots
            if (this.xDistribPlot && this.distribVisibility) {
                this.xDistribPlot.valuesScale.domain(this.xScale.domain());
                this.xDistribPlot.update(ScatterPlot.DOMAIN, plotSelection.select(".distribGroup"));
            }
                
            if (this.yDistribPlot && this.distribVisibility) {
                this.yDistribPlot.valuesScale.domain(this.yScale.domain());
                this.yDistribPlot.update(ScatterPlot.DOMAIN, plotSelection.select(".distribGroup"));
            }

            // Vertical violin plots
            if (this.xColumn.categories) {
                const xCategories = this.xColumn.categories;
                const fullXScale = d3.scaleLinear()
                    .range(this.xScale.range())
                    .domain(this.xColumn.domain());

                plotSelection.selectAll<SVGGElement, DistributionPlot>(".ver.violinGroup").each(function(violinPlot, i) {
                    const violinRange = ScatterPlot.verViolinRange(fullXScale, i, xCategories.length);
                    if (brushZone) {
                        const range = violinRange.map(fullXScale.invert).map(thisPlot.xScale).map(ScatterPlot.undef2Nan);
                        violinPlot.distribScaleRange(range);
                    }
                    else {
                        violinPlot.distribScaleRange(violinRange);
                    }
                    violinPlot.valuesScale.domain(thisPlot.yScale.domain());
                    violinPlot.update(ScatterPlot.DOMAIN, d3.select(this));
                });
            }

            // Horizontal violin plots
            if (this.yColumn.categories) {
                const yCategories = this.yColumn.categories;
                const fullYScale = d3.scaleLinear()
                    .range(this.yScale.range())
                    .domain(this.yColumn.domain());

                plotSelection.selectAll<SVGGElement, DistributionPlot>(".hor.violinGroup").each(function(violinPlot, i) {
                    const violinRange = ScatterPlot.horViolinRange(fullYScale, i, yCategories.length);
                    if (brushZone) {
                        const range = violinRange.map(fullYScale.invert).map(thisPlot.yScale).map(ScatterPlot.undef2Nan);
                        violinPlot.distribScaleRange(range);
                    }
                    else {
                        violinPlot.distribScaleRange(violinRange);
                    }
                    violinPlot.valuesScale.domain(thisPlot.xScale.domain());
                    violinPlot.update(ScatterPlot.DOMAIN, d3.select(this));
                });
            }
        }

        private zoomBrushClass() {
            return "zoombrush_plot" + this.index;
        }

        distribRepChange(newType: number) {
            this.distribType = newType;

            if (this.xDistribPlot) {
                this.xDistribPlot.distribType = newType;
            }
            if (this.yDistribPlot) {
                this.yDistribPlot.distribType = newType;
            }
            this.verViolinPlots.forEach(function(violinPlot) { violinPlot.distribType = newType; });
            this.horViolinPlots.forEach(function(violinPlot) { violinPlot.distribType = newType; });

            const plotSelection = this.plotSelection();
            this.drawDistribPlots(ScatterPlot.SHAPE, plotSelection);
            this.drawVerViolinPlots(ScatterPlot.SHAPE, plotSelection);
            this.drawHorViolinPlots(ScatterPlot.SHAPE, plotSelection);
        }
        
        regressionRepChange(newType: number) {
            this.regressionType = newType;

            const plotSelection = this.plotSelection();
            this.drawRegressionPlots(ScatterPlot.SHAPE, plotSelection);
        }
        
        private static undef2Nan(value: number | undefined) {
            return typeof value === "undefined" ? NaN : value;
        }

        private static verViolinRange(
            scale: d3.ScaleLinear<number, number>,
            catIndex: number,
            catCount: number
        ) {
            const min = ScatterPlot.undef2Nan(scale(catIndex + 0.5 / SpConst.CAT_RATIO));
            const rangeLength = Math.abs(scale.range()[1] - scale.range()[0]);
            return [min, min + rangeLength / catCount / 3];
        }

        private static horViolinRange(
            scale: d3.ScaleLinear<number, number>,
            catIndex: number,
            catCount: number
        ) {
            const max = ScatterPlot.undef2Nan(scale(catIndex + 0.5 / SpConst.CAT_RATIO));
            const rangeLength = Math.abs(scale.range()[1] - scale.range()[0]);
            return [max, max - rangeLength / catCount / 3];
        }

        changeMouseMode(mouseMode: string) {
            this.mouseMode = mouseMode;

            if (this.xDistribPlot) {
                this.xDistribPlot.mouseMode = mouseMode;
            }
            if (this.yDistribPlot) {
                this.yDistribPlot.mouseMode = mouseMode;
            }
            this.verViolinPlots.forEach(function(violinPlot) { violinPlot.mouseMode = mouseMode; });
            this.horViolinPlots.forEach(function(violinPlot) { violinPlot.mouseMode = mouseMode; });
        }

        public canvasSelector(picking: boolean) {
            return this.bindto + " .canvas" + this.index + (picking ? ".picking" : ".drawing");
        }

        public drawCanvas(picking: boolean) {
            this.pickingReady = picking;

            const canvasSelector = this.canvasSelector(picking);
            let canvas = d3.select<HTMLCanvasElement, unknown>(canvasSelector);
            if (canvas.empty()) {
                canvas = d3.select(this.bindto + " .MultiPlot .canvasGroup" + this.index + (picking ? ".picking" : ".drawing") + " div").append<HTMLCanvasElement>("xhtml:canvas")
                    .attr("class", "canvas" + this.index + (picking ? " picking" : " drawing"));

                if (picking) {
                    canvas.style("display", "none");
                }
            }

            const xScaleRange = this.xScale.range();
            const yScaleRange = this.yScale.range();

            canvas
                .attr("width", xScaleRange[1] - xScaleRange[0])
                .attr("height", yScaleRange[0] - yScaleRange[1]);

            const canvasNode = canvas.node();
            if (!canvasNode) {
                console.error("canvasNode is null")
                return;
            }

            const context2d = canvasNode.getContext("2d", { willReadFrequently: true });
            if (!context2d) {
                console.error("context2d is null")
                return;
            }

            context2d.clearRect(0, 0, this.width, this.height);

            new PointsPlot(this).drawCanvas(picking);
        }

        private codeAt(coords: [number, number]) {
            if (!this.pickingReady) {
                this.drawCanvas(true);
            }
            const canvasSelector = this.canvasSelector(true);
            const canvasNode = d3.select<HTMLCanvasElement, unknown>(canvasSelector).node();
            if (!canvasNode) {
                console.error("canvasNode is null for:", canvasSelector)
                return undefined;
            }

            const context2d = canvasNode.getContext("2d", { willReadFrequently: true });
            if (!context2d) {
                console.error("context2d is null")
                return undefined;
            }

            const xScaleRange = this.xScale.range();
            const yScaleRange = this.yScale.range();
            const xPlot = -xScaleRange[0];
            const yPlot = -yScaleRange[1];
            
            const color = context2d.getImageData(xPlot + coords[0], yPlot + coords[1], 1, 1).data;
            const code = (color[2] + (color[1] << 8) + (color[0] << 16));
            if (color[3] !== 0 && code < this.spData.sampleData.length) {
                return code;
            }
            return undefined;
        }

        private canvasMousemove(coords: [number, number]) {
            const code = this.codeAt(coords);
            if (typeof code === "undefined") {
                this.canvasMouseout();
            }
            else if (code < this.spData.sampleData.length) {
                this.spData.changeHlPoint(code, this, true);
                this.spData.sendHlPointEvent(code);
            }
        }

        private canvasMouseout() {
            this.spData.changeHlPoint(null, this, true);
            this.spData.sendHlPointEvent(null);
        }

        private canvasClick(coords: [number, number]) {
            const code = this.codeAt(coords);
            if (typeof code !== "undefined" && code < this.spData.sampleData.length) {
                this.spData.sendClickEvent(code);
            }
        }
    }