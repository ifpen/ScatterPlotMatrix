import * as d3 from "d3";
import { PlotConfig, SpConst, UpdateType } from "./spConst";
import { DistributionPlot } from "./distributionPlot";
import { Style } from "./style";
import { SpData } from "./spData";
import { ExpFormat } from "./expFormat";
import { ScatterPlot } from "./scatterPlot";
import { Column } from "./column";

    export class DiagPlot {
        static readonly margin = { l: 60, r: 10, b: 50, t: 5 };

        static readonly cslRight = 30;

        static readonly cslLeft = 10;

        static readonly cslWidth = 20;

        static readonly cslTotalWidth = DiagPlot.cslRight + DiagPlot.cslLeft + DiagPlot.cslWidth;

        static readonly INIT: UpdateType = 1;

        static readonly SHAPE: UpdateType = 1 << 1;

        static readonly PALETTE: UpdateType = 1 << 2;

        static readonly Z_AXIS: UpdateType = 1 << 3;

        static readonly RANGE: UpdateType = 1 << 4;

        static readonly DOMAIN: UpdateType = 1 << 5;

        bindto: string;

        spData: SpData;

        index: number;

        xPlot = 0;

        yPlot = 0;

        width: number = 0;

        height: number = 0;

        xColumn: Column;

        zColumn: Column | null;

        row: number;

        col: number;

        mouseMode: string;

        continuousCsId: string;

        categoricalCsId: string;

        distribType: number;

        xScale = d3.scaleLinear();

        axisVisibility = { xTitle: true, xValues: true, yTitle: true, yValues: true };

        xAxis = d3.axisBottom(this.xScale)
            .tickFormat(DiagPlot.prototype.formatXValue.bind(this));

        yScale = d3.scaleLinear();

        yAxis = d3.axisLeft(this.yScale)
            .tickFormat(ExpFormat.format);

        contColorScale: d3.ScaleSequential<string>;

        catColorScale: d3.ScaleOrdinal<number, string>;

        // eslint-disable-next-line no-use-before-define
        brush: d3.BrushBehavior<DiagPlot> | null = null;

        dblClickTimeout: number | null = null;

        distribPlot: DistributionPlot | null = null;

        style: Style;

        constructor(spData: SpData, config: PlotConfig) {
            this.spData = spData;

            this.bindto = config.bindto;
            this.index = config.index;
            this.xColumn = spData.columns[spData.dimensions[0]]; 
            this.zColumn = spData.columns[spData.dimensions[0]]; 
            this.row = config.row; 
            this.col = config.col; 
            this.mouseMode = config.mouseMode;
            this.continuousCsId = config.continuousCsId;
            this.categoricalCsId = config.categoricalCsId;
            this.distribType = config.distribType;
            this.axisVisibility = config.axisVisibility;

            this.contColorScale = d3.scaleSequential(SpConst.CONTINUOUS_CS[this.continuousCsId]);
            this.catColorScale = SpConst.CATEGORIAL_CS[this.categoricalCsId];
            this.style = config.style;
        }

        setXColumn(column: Column) {
            this.xColumn = column;
            this.distribPlot = null;
        }

        setZColumn(column: Column | null) {
            this.zColumn = column;
        }

        formatXValue(value: number) {
            return this.xColumn.formatedValue(value);
        }

        formatZValue(value: number) {
            return this.zColumn === null ? "No Z axis" : this.zColumn.formatedValue(value);
        }

        draw(updateType: UpdateType) {
            this.xScale.range([0, this.width - ScatterPlot.padding.r])
            this.yScale.range([this.height, ScatterPlot.padding.t]);
            this.updateColorScales();
            
            const plotSelection = this.plotSelection();
            this.drawSpRect(updateType, plotSelection);
            this.drawDistribPlots(updateType, plotSelection);
            
            this.updateXScaleDomain();
            this.updateYScaleDomain();
            this.drawXAxis(updateType, plotSelection);
            this.drawYAxis(updateType, plotSelection);

            this.drawBrush(updateType, plotSelection);
        }

        private drawSpRect(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, DiagPlot, d3.BaseType, unknown>
        ) {
            if (updateType & DiagPlot.INIT) {
                // Add a rect to allow highligthing
                const xScaleRange = this.xScale.range();
                const yScaleRange = this.yScale.range();
                const spRect = plotSelection.select<SVGGElement>(".spArea")
                    .append("rect")
                    .attr("class", "spRect")
                    .attr("x", xScaleRange[0])
                    .attr("y", yScaleRange[1])
                    .attr("width", xScaleRange[1] - xScaleRange[0])
                    .attr("height", yScaleRange[0] - yScaleRange[1]);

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
            }
        }

        hlGraph(highlight: boolean) {
            const plotSelection = this.plotSelection();
            plotSelection.select(".spRect")
                .classed("hlGraph", highlight);
        }

        // eslint-disable-next-line max-lines-per-function
        drawDistribPlots(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, DiagPlot, d3.BaseType, unknown>
        ) {
            const distribGroup = plotSelection.select<SVGGElement>(".distribGroup");
            
            // Horizontal Distrib Plot
            if (updateType & DiagPlot.INIT || !this.distribPlot) {
                this.distribPlot = new DistributionPlot(
                    this.spData, this.xColumn, {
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
                this.distribPlot.generate(distribGroup, `${this.bindto}-tile-clip`);
            }
            if (updateType & (DiagPlot.INIT | DiagPlot.SHAPE | DiagPlot.RANGE | DiagPlot.DOMAIN | DiagPlot.Z_AXIS)) {
                this.distribPlot
                    .valuesScaleRange(this.xScale.range())
                    .computePlot(this.zColumn)
                    .distribScaleRange(this.yScale.range());
            }
            if (updateType & (DiagPlot.INIT | DiagPlot.PALETTE | DiagPlot.Z_AXIS)) {
                this.distribPlot.colorScale(this.catColorScale);
            }
            this.distribPlot.update(updateType, distribGroup);
        }

        private updateXScaleDomain() {
            this.xScale
                .range([0, this.width - ScatterPlot.padding.r])
                .domain(this.xColumn.domain());

            if (this.xColumn.categories === null) {
                this.xScale.nice();
            }

            this.xAxis.scale(this.xScale)
                .ticks(this.xColumn.axisTicks())
                .tickSize(-this.height + ScatterPlot.padding.t);
        }

        public updateYScaleDomain() {
            if (this.distribPlot === null) {
                console.error("updateYScaleDomain, 'distribPlot' is null");
            }
            else {
                this.yScale
                    .domain(this.distribPlot.useHistogramRep() 
                        ? this.distribPlot.mainDistrib.cutHistoScale.domain()
                        : this.distribPlot.mainDistrib.cutDensityScale.domain()
                    )
                    .nice();
                this.yAxis.scale(this.yScale)
                    .ticks(5)
                    .tickSize(-this.width + ScatterPlot.padding.r);
                }
        }

        private updateColorScales() {
            const zColumn = this.zColumn;
            if (zColumn === null) {
                return;
            }

            if (zColumn.categories === null) {
                const [zMin, zMax] = zColumn.domain();
                this.contColorScale = d3.scaleSequential(SpConst.CONTINUOUS_CS[this.continuousCsId])
                    .domain([zMin, zMax]);
            }
            else {
                const zMax = zColumn.domain()[1];
                this.catColorScale = SpConst.CATEGORIAL_CS[this.categoricalCsId]
                    .domain(d3.range(zMax));
            }
        }

        private drawXAxis(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, DiagPlot, d3.BaseType, unknown>
        ) {
            if (updateType & (DiagPlot.INIT | DiagPlot.RANGE | DiagPlot.DOMAIN | DiagPlot.SHAPE)) {
                const axesGroup = plotSelection.select<SVGGElement>(".axesGroup");

                if (updateType & DiagPlot.INIT) {
                    axesGroup.append("g")
                        .attr("class", "x axis")
                        .attr("transform", "translate(0," + this.height + ")");

                    if (this.axisVisibility.xTitle) {
                        const x = (this.width - ScatterPlot.padding.r) / 2;
                        const y = this.height + DiagPlot.margin.b / 2;
                        axesGroup.append("text")
                            .attr("class", "x scatterlabel")
                            .attr("x", x)
                            .attr("y", y)
                            .attr("text-anchor", "middle")
                            .attr("dominant-baseline", "middle");
                    }
                }

                axesGroup.select<SVGGElement>(".x.axis").call(this.xAxis)
                    .selectAll(".tick text")
                    .attr("transform", "rotate(45)")
                    .style("text-anchor", "start")
                    .attr("display", this.axisVisibility.xValues ? "block" : "none");
                if (this.axisVisibility.xTitle) {
                    axesGroup.select(".x.scatterlabel").text(this.xColumn.label.replace(/<br>/gi, " "));
                }
            }
        }

        public drawYAxis(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, DiagPlot, d3.BaseType, unknown>
        ) {
            if (updateType & (DiagPlot.INIT | DiagPlot.RANGE | DiagPlot.DOMAIN | DiagPlot.SHAPE)) {
                const axesGroup = plotSelection.select<SVGGElement>(".axesGroup");

                if (updateType & DiagPlot.INIT) {
                    axesGroup.append("g")
                        .attr("class", "y axis");

                    if (this.axisVisibility.xTitle) {
                        const x = -DiagPlot.margin.l * 0.7;
                        const y = (this.height + ScatterPlot.padding.t) / 2;
                        axesGroup.append("text")
                            .attr("class", "y scatterlabel")
                            .attr("transform", "translate(" + x + "," + y + ")rotate(270)")
                            .attr("dominant-baseline", "baseline")
                            .attr("text-anchor", "middle");
                    }
                }

                axesGroup.select<SVGGElement>(".y.axis").call(this.yAxis)
                    .selectAll(".tick text").attr("display", this.axisVisibility.yValues ? "block" : "none");
                if (this.axisVisibility.yTitle) {
                    axesGroup.select(".y.scatterlabel").text(this.xColumn.label.replace(/<br>/gi, " "));
                }
            }
        }

        fixBrush() {
            const plotSelection = this.plotSelection();

            if (this.mouseMode === SpConst.tooltipMouse.key) {
                plotSelection.selectAll(".selection").style("display", "none");
                plotSelection.selectAll(".handle").style("display", "none");
                plotSelection.selectAll(".overlay").style("pointer-events", "auto");
            }
            else {
                plotSelection.selectAll(".selection").style("display", null);
                plotSelection.selectAll(".handle").style("display", null);
                plotSelection.selectAll(".overlay").style("pointer-events", "all");
            }
            if (this.mouseMode === SpConst.filterMouse.key) {
                this.drawBrush(ScatterPlot.RANGE, plotSelection);
            }
        }

        drawBrush(
            updateType: UpdateType,
            plotSelection: d3.Selection<SVGGElement, DiagPlot, d3.BaseType, unknown>
        ) {
            const spArea = plotSelection.select<SVGGElement>(".spArea");

            if (updateType & DiagPlot.INIT || !this.brush) {
                this.brush = d3.brush<DiagPlot>()
                    // At the end of a brush gesture (such as on mouseup), apply an action according to 'mouseMode'
                    .on("end", (event) => {
                        const brushZone = event.selection;
                        this.brushend(brushZone);
                    });

                // Set brushable area
                const xExtent = [
                    this.xScale.range()[0],
                    this.yScale.range()[1]
                ] as [number, number];
                const yExtent = [
                    this.xScale.range()[1],
                    this.yScale.range()[0]
                ] as [number, number];

                this.brush.extent([xExtent, yExtent]);
                
                // Create the SVG elements necessary to display the brush selection and to receive input events for interaction
                spArea.call(this.brush);
            }
        }

        // eslint-disable-next-line max-lines-per-function
        brushend(brushZone: [[number, number], [number, number]] | null) {
            if (!this.brush) {
                return;
            }
            const thisPlot = this;

            if (this.mouseMode === SpConst.zoomMouse.key) {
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
                    plotSelection.select<SVGGElement>(".spArea").call(this.brush.clear);
                } else {
                    this.xScale.domain(this.xColumn.domain());
                    if (this.distribPlot) {
                        this.yScale.domain(this.distribPlot.mainDistrib.cutDensityScale.domain());
                    }
                }
                if (this.xColumn.categories === null) {
                    this.xScale.nice();
                }

                // Zoom for axes
                this.drawXAxis(DiagPlot.DOMAIN, plotSelection);
                this.drawYAxis(DiagPlot.DOMAIN, plotSelection);

                // Zoom for brush
                this.drawBrush(DiagPlot.DOMAIN, plotSelection);

                // Zoom for distribution plot
                if (this.distribPlot) {
                    this.distribPlot.valuesScale.domain(this.xScale.domain());
                    this.distribPlot.update(DiagPlot.DOMAIN, plotSelection.select(".distribGroup"));
                }
            }
        }

        plotSelection(plotSelection?: d3.Selection<SVGGElement, DiagPlot, d3.BaseType, unknown>) {
            if (plotSelection) {
                return plotSelection;
            }
            const thisPlot = this;

            const mspGroup = d3.select(this.bindto + " .mspGroup");
            return mspGroup.selectAll<SVGGElement, DiagPlot>(".diagPlot")
                .filter(function (plot) {
                    return plot.row === thisPlot.row && plot.col === thisPlot.col;
                });
        }

        distribRepChange(newType: number) {
            this.distribType = newType;
            if (this.distribPlot) {
                this.distribPlot.distribType = newType;
            }
            const plotSelection = this.plotSelection();
            this.drawDistribPlots(DiagPlot.SHAPE, plotSelection);
            this.updateYScaleDomain();
            this.drawYAxis(DiagPlot.SHAPE, plotSelection);
        }

        changeMouseMode(mouseMode: string) {
            this.mouseMode = mouseMode;

            if (this.distribPlot) {
                this.distribPlot.mouseMode = mouseMode;
            }
        }
    }