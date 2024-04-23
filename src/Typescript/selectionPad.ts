import * as d3 from "d3";
import { MultipleScatterPlot } from "./multipleScatterPlot";
import { ScatterPlot } from "./scatterPlot";
import { SpData } from "./spData";

    export class SelectionPad {
        static readonly spSize = 60;

        static readonly spMargin = 1;

        msp: MultipleScatterPlot;

        // Index of last selected row (useful when Shift key is used)
        lastSelectedPlotIndex = 0;

        selectionPadId: string | null | undefined;

        selectedPlots = new Set<ScatterPlot>();

        constructor(multipleScatterPlot: MultipleScatterPlot) {
            this.msp = multipleScatterPlot;
            this.selectionPadId = null;
        }

        generate(selectionPadId: string | null | undefined) {
            this.selectionPadId = selectionPadId;
            this.selectedPlots.add(this.msp.scatterPlotList[0]);
            return this;
        }

        update() {
            const thisPad = this;

            const selectionPad = (this.selectionPadId && !d3.select("#" + this.selectionPadId).empty())
                ? d3.select("#" + this.selectionPadId)
                : d3.select(this.msp.bindto + " .selectionPad");

            selectionPad.select("svg").remove();

            const svg = selectionPad.append("svg")
                .attr("width", SelectionPad.spSize + 2 * SelectionPad.spMargin)
                .attr("height", SelectionPad.spSize + 2 * SelectionPad.spMargin)
                .append("g")
                .attr("transform", "translate(" + SelectionPad.spMargin + "," + SelectionPad.spMargin + ")");

            const visiblePlotList = thisPad.msp.visibilityPad.visibleScatterPlots();
            svg.selectAll(".selectionCell")
                .data(visiblePlotList)
                .enter().append("rect")
                .attr("class", "selectionCell")
                .attr("x", function (plot) {
                    return thisPad.msp.visibilityPad.vcell(plot).vcol * SelectionPad.spSize / thisPad.msp.visibilityPad.nCol;
                })
                .attr("y", function (plot) {
                    return thisPad.msp.visibilityPad.vcell(plot).vrow * SelectionPad.spSize / thisPad.msp.visibilityPad.nRow;
                })
                .attr("width", SelectionPad.spSize / this.msp.visibilityPad.nCol)
                .attr("height", SelectionPad.spSize / this.msp.visibilityPad.nRow)
                .style("fill", function (plot) { 
                    return thisPad.selectedPlots.has(plot) ? "steelblue" : "#999"; 
                })
                .attr("fill-opacity", 0.8)
                .style("stroke", "aliceblue")
                .style("stroke-width", "1")
                .on("mouseover", function () {
                    d3.select(this).attr("fill-opacity", 1);
                })
                .on("mouseout", function () {
                    d3.select(this).attr("fill-opacity", 0.8);
                })
                .on("click", function (event, plot) {
                    thisPad.click(event, plot);
                });
            return this;
        }

        private click(event: MouseEvent, plot: ScatterPlot) {
            const thisPad = this;

            let selectionPad = d3.select("#selectionPad");
            if (selectionPad.empty()) {
                selectionPad = d3.select(this.msp.bindto + " .selectionPad");
            }
            const svg = selectionPad.select("svg");

            const plotIndex = plot.index;
            if (event.ctrlKey && event.shiftKey && this.lastSelectedPlotIndex !== -1) {
                const range =
                    plotIndex < this.lastSelectedPlotIndex
                        ? d3.range(plotIndex, this.lastSelectedPlotIndex + 1)
                        : d3.range(this.lastSelectedPlotIndex, plotIndex + 1);
                this.addSelection(range);
                this.lastSelectedPlotIndex = plotIndex;
            } else if (event.shiftKey && this.lastSelectedPlotIndex !== -1) {
                const range =
                    plotIndex < this.lastSelectedPlotIndex
                        ? d3.range(plotIndex, this.lastSelectedPlotIndex + 1)
                        : d3.range(this.lastSelectedPlotIndex, plotIndex + 1);
                this.setSelection(range);
                this.lastSelectedPlotIndex = plotIndex;
            } else if (event.ctrlKey) {
                if (this.selectedPlots.has(plot)) {
                    this.lastSelectedPlotIndex = -1;
                    this.removeSelection([plotIndex]);
                } else {
                    this.lastSelectedPlotIndex = plotIndex;
                    this.addSelection([plotIndex]);
                }
            } else {
                this.lastSelectedPlotIndex = plotIndex;
                this.setSelection([plotIndex]);
            }

            svg.selectAll<SVGRectElement, ScatterPlot>(".selectionCell")
                .style("fill", function (plot2) {
                    return thisPad.selectedPlots.has(plot2) ? "steelblue" : "#999"; 
            });
            
            this.sendSelectionEvent();
        }

        private addSelection(range: number[]) {
            this.rangePlots(range).forEach(plot => this.selectedPlots.add(plot))
        }

        private setSelection(range: number[]) {
            this.selectedPlots.clear();
            this.rangePlots(range).forEach(plot => this.selectedPlots.add(plot))
        }

        private removeSelection(range: number[]) {
            this.rangePlots(range).forEach(plot => this.selectedPlots.delete(plot))
        }

        private rangePlots(range: number[]) {
            const visiblePlots = this.msp.visibilityPad.visibleScatterPlots();
            return visiblePlots.filter(plot => range.includes(plot.index));
        }

        updateAxesSelectors() {
            const plot = [...this.selectedPlots][0];

            this.updateXSelector(plot.xColumn.dim);
            this.updateYSelector(plot.yColumn.dim);
            if (plot.zColumn !== null) {
                this.updateZSelector(plot.zColumn.dim);
            }
        }

        private updateXSelector(dim: string) {
            const xAxisSelectNode = d3.select<HTMLSelectElement, unknown>(this.msp.bindto + " .ParamSelect.XAxis>select").node();
            if (xAxisSelectNode) {
                const selectedIndex = this.msp.spData.dimensions.indexOf(dim);
                if (selectedIndex === -1) {
                    console.error("Dim of X axis not found => selectedIndex cannot be updated");
                }
                else {
                    xAxisSelectNode.selectedIndex = selectedIndex;
                }
            }

        }

        private updateYSelector(dim: string) {
            const yAxisSelectNode = d3.select<HTMLSelectElement, unknown>(this.msp.bindto + " .ParamSelect.YAxis>select").node();
            if (yAxisSelectNode) {
                const selectedIndex = this.msp.spData.dimensions.indexOf(dim);
                if (selectedIndex === -1) {
                    console.error("Dim of Y axis not found => selectedIndex cannot be updated");
                }
                else {
                    yAxisSelectNode.selectedIndex = selectedIndex;
                }
            }
        }

        private updateZSelector(dim: string) {
            const zAxisSelectNode = d3.select<HTMLSelectElement, unknown>(this.msp.bindto + " .ParamSelect.ZAxis>select").node();
            if (zAxisSelectNode) {
                const selectedIndex = this.msp.spData.dimensions.indexOf(dim);
                if (selectedIndex === -1) {
                    const allDimensions = Object.keys(this.msp.spData.sampleData[0]);
                    if (allDimensions.indexOf(dim) === -1) {
                        console.error("Dim of Z axis not found => selectedIndex cannot be updated");
                    }
                    else {
                        console.warn("Dim of Z axis not found => selectedIndex cannot be updated");
                    }
                }
                else {
                    zAxisSelectNode.selectedIndex = selectedIndex;
                }
            }
        }

        setXAxis(dim: string) {
            if (!this.msp.spData.columns[dim]) {
                console.error("setXAxis called with unknown dim:", dim);
                return;
            }
            const thisPad = this;

            this.selectedPlots.forEach(plot => {
                if (plot.xColumn.dim !== dim) {
                    plot.setXColumn(thisPad.msp.spData.columns[dim]);
                    plot.draw(ScatterPlot.SHAPE);
                }
            });

            const plot = [...this.selectedPlots][0];
            this.updateXSelector(plot.xColumn.dim);
        }
        
        setYAxis(dim: string) {
            if (!this.msp.spData.columns[dim]) {
                console.error("setYAxis called with unknown dim:", dim);
                return;
            }
            const thisPad = this;

            this.selectedPlots.forEach(plot => {
                if (plot.yColumn.dim !== dim) {
                    plot.setYColumn(thisPad.msp.spData.columns[dim]);
                    plot.draw(ScatterPlot.SHAPE);
                }
            });

            const plot = [...this.selectedPlots][0];
            this.updateYSelector(plot.yColumn.dim);
        }
        
        setZAxis(dim: string | null) {
            if (dim !== null && !this.msp.spData.columns[dim]) {
                console.error("setZAxis called with unknown dim:", dim);
                return;
            }
            const zColumn = dim === null 
                ? null 
                : this.msp.spData.columns[dim];

            this.selectedPlots.forEach(plot => {
                const plotDim = plot.zColumn === null 
                    ? null 
                    : plot.zColumn.dim;
                if (plotDim !== dim) {
                    plot.setZColumn(zColumn);
                    plot.draw(ScatterPlot.Z_AXIS);
                }
            });

            if (d3.select(this.msp.bindto + " .mspDiv.withWidgets").size() !== 0) {
                d3.select(`#${this.msp.id()}_zAxisUsed`).property("checked", zColumn !== null);
                if (zColumn !== null) {
                    this.updateZSelector(zColumn.dim);
                }
            }
        }
        
        sendSelectionEvent() {
            this.updateAxesSelectors();

            const selectionValue = [...this.selectedPlots].map(plot => { 
                const zDim = plot.zColumn === null 
                    ? null 
                    : plot.zColumn.dim;
                return {
                    plotIndex: plot.index,
                    xDim: plot.xColumn.dim,
                    yDim: plot.yColumn.dim,
                    zDim: zDim
                }
            });
            const eventDescr = {
                type: MultipleScatterPlot.SELECTION_EVENT,
                value: selectionValue
            }
            this.msp.spData.dispatch.call(SpData.PLOT_EVENT, undefined, eventDescr);
        }

    }