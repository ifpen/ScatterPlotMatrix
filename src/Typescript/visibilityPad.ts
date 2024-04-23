import * as d3 from "d3";
import { MultipleScatterPlot } from "./multipleScatterPlot";
import { ScatterPlot } from "./scatterPlot";

    export class VisibilityPad {
        static readonly vpSize = 60;

        static readonly vpMargin = 1;

        msp: MultipleScatterPlot;

        nCol = 0;

        nRow = 0;

        hidePlots: Set<ScatterPlot> = new Set();

        constructor(multipleScatterPlot: MultipleScatterPlot) {
            this.msp = multipleScatterPlot;
        }

        // eslint-disable-next-line max-lines-per-function
        generate(
            visibilityPadId: string | null | undefined, 
            visiblePlots: boolean[] | null | undefined
        ) {
            const thisPad = this;

            this.hidePlots.clear();
            if (Array.isArray(visiblePlots)) {
                this.msp.scatterPlotList.forEach(function(sp, i) {
                    const index = i % visiblePlots.length;
                    if (!visiblePlots[index]) {
                        thisPad.hidePlots.add(sp);
                    }
                });
            }

            const visibilityPad = (visibilityPadId && !d3.select("#" + visibilityPadId).empty())
                ? d3.select("#" + visibilityPadId)
                : d3.select(this.msp.bindto + " .visibilityPad");

            visibilityPad.select("svg").remove();
            const vpSvg = visibilityPad.append("svg")
                .attr("width", VisibilityPad.vpSize + 2 * VisibilityPad.vpMargin)
                .attr("height", VisibilityPad.vpSize + 2 * VisibilityPad.vpMargin)
                .append("g")
                .attr("transform", "translate(" + VisibilityPad.vpMargin + "," + VisibilityPad.vpMargin + ")");

            vpSvg.selectAll(".visibityCell")
                .data(this.msp.scatterPlotList)
                .enter().append("rect")
                .attr("class", "visibityCell")
                .style("fill", function (plot) { return thisPad.hidePlots.has(plot) ? "#999" : "steelblue"; })
                .style("stroke", "aliceblue")
                .style("stroke-width", "1")
                .attr("fill-opacity", 0.8)
                .attr("x", function (plot) {
                    return plot.col * VisibilityPad.vpSize / MultipleScatterPlot.grid.nCol;
                })
                .attr("y", function (plot) {
                    return plot.row * VisibilityPad.vpSize / MultipleScatterPlot.grid.nRow;
                })
                .attr("height", VisibilityPad.vpSize / MultipleScatterPlot.grid.nCol)
                .attr("width", VisibilityPad.vpSize / MultipleScatterPlot.grid.nRow)
                .on("mouseover", function (_event, plot) {
                    d3.select(this).attr("fill-opacity", 1);
                    thisPad.showScatterNumber(plot);
                })
                .on("mouseout", function () {
                    d3.select(this).attr("fill-opacity", 0.8);
                    d3.selectAll(thisPad.msp.bindto + " .scatterNumber").style("display", "none");
                })
                .on("click", function (_event, plot) {
                    const visible = thisPad.toogleVisibility(plot);
                    d3.select(this).style("fill", visible ? "steelblue" : "#999");
                    thisPad.displayedPlotsChange();

                    thisPad.msp.removePlots();
                    thisPad.msp.updatePlots(ScatterPlot.INIT);
                    thisPad.showScatterNumber(plot);

                    thisPad.msp.selectionPad.update();

                    thisPad.msp.fixBrush();
                });
            this.displayedPlotsChange();
            return this;
        }

        showScatterNumber(plot: ScatterPlot) {
            d3.selectAll(this.msp.bindto + " .scatterNumber").style("display", "block");
            d3.selectAll<SVGGElement, ScatterPlot>(this.msp.bindto + " .scatterPlot").select(".scatterNumber")
                .classed("greyed", function (plot2: ScatterPlot) {
                    return plot.row !== plot2.row || plot.col !== plot2.col;
                });
        }

        private toogleVisibility(plot: ScatterPlot) {
            if (this.hidePlots.has(plot)) {
                this.hidePlots.delete(plot);
                return true;
            }
            else {
                this.hidePlots.add(plot);
                return false;
            }
        }

        visibleScatterPlots() {
            return this.msp.scatterPlotList.filter(plot => !this.hidePlots.has(plot));
        }

        vcell(plot: ScatterPlot) {
            const visiblePlotList = this.visibleScatterPlots();
            const vi = visiblePlotList.indexOf(plot);
            return {
                vrow: Math.floor(vi / this.nCol),
                vcol: vi % this.nCol
            }
        }

        visible(plot: ScatterPlot) {
            return !this.hidePlots.has(plot);
        }

        displayedPlotsChange() {
            const visiblePlotList = this.visibleScatterPlots();
            this.nCol = Math.ceil(Math.sqrt(visiblePlotList.length));
            this.nRow = Math.ceil(visiblePlotList.length / this.nCol);
        }

    }