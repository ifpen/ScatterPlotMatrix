import * as d3 from "d3";
import { ScatterPlot } from "./scatterPlot";
import { BrushDef, BrushSelection, XYCutoff } from "./spConst";

    export class MultiBrush {
        // Keep the actual d3-brush functions and their IDs in a list
        brushDefList: BrushDef[] = [];

        plot: ScatterPlot;

        constructor(plot: ScatterPlot) {
            this.plot = plot;

            // Add new empty BrushDef
            this.addNewBrushDef();
            this.applyDataJoin();
        }

        static multiBrushClass(plotIndex: number) {
            return "multibrush_plot" + plotIndex;
        }

        static brushClass(plotIndex: number, brushDef: BrushDef) {
            return "brush" + brushDef.id + "_plot" + plotIndex;
        }

        brushClass(brushDef: BrushDef) {
            return MultiBrush.brushClass(this.plot.index, brushDef);
        }

        private addNewBrushDef(initialXYCutoff?: XYCutoff) {
            const thisMB = this;

            const tlCorner = [
                this.plot.xScale.range()[0],
                this.plot.yScale.range()[1]
            ] as [number, number];
            const brCorner = [
                this.plot.xScale.range()[1],
                this.plot.yScale.range()[0]
            ] as [number, number];

            const brush = d3.brush()
                .handleSize(4)
                // Set brushable area
                .extent([tlCorner, brCorner])
                // When the brush moves (such as on mousemove), update cutoffs of scatter plots
                .on("brush", function() {
                    thisMB.updatePlotCutoffs();
                    thisMB.plot.spData.sendCutoffEvent(true);
                })
                // At the end of a brush gesture (such as on mouseup), update cutoffs of scatter plots and 'brushDefList'
                .on("end", function() {
                    thisMB.updatePlotCutoffs();
                    thisMB.updateBrushDefList();
                    thisMB.plot.spData.sendCutoffEvent(false);
                });

            const newBrushDef: BrushDef = {
                id: this.brushDefList.length,
                brush: brush,
                initialXYCutoff: initialXYCutoff
            };

            this.brushDefList.push(newBrushDef);

            return newBrushDef;
        }

        // eslint-disable-next-line max-lines-per-function
        private applyDataJoin() {
            const thisMB = this;

            const brushGroup = d3.select(thisMB.plot.bindto + " ." + MultiBrush.multiBrushClass(this.plot.index))
                .selectAll<SVGGElement, BrushDef>(".brush")
                .data(this.brushDefList, brushDef => brushDef.id.toString());

            // Set up a new BrushBehavior for each entering Brush
            brushGroup.enter().insert("g", ".brush")
                .attr("class", function(brushDef: BrushDef) {
                    return ["brush", thisMB.brushClass(brushDef)].join(" ");
                })
                .each(function(brushDef: BrushDef, brushIndex: number) {
                    d3.select(this).call(brushDef.brush);

                    // if entering Brush has an initialCutoff, modify BrushBehavior selection
                    if (brushDef.initialXYCutoff) {
                        if (brushDef.initialXYCutoff[0] && brushDef.initialXYCutoff[1]) {
                            const tlCorner = [
                                thisMB.plot.xScale(brushDef.initialXYCutoff[0][0]),
                                thisMB.plot.yScale(brushDef.initialXYCutoff[1][1])
                            ] as [number, number];
                            const brCorner = [
                                thisMB.plot.xScale(brushDef.initialXYCutoff[0][1]),
                                thisMB.plot.yScale(brushDef.initialXYCutoff[1][0])
                            ] as [number, number];
                            d3.select(this).call(d3.brush().move, [tlCorner, brCorner]);
                        }
                        else {
                            console.error(`Plot (${thisMB.plot.xColumn.dim}, ${thisMB.plot.yColumn.dim}), brush ${brushIndex}, unexpected initialXYCutoff: ${brushDef.initialXYCutoff}`);
                        }
                    }
                });

            brushGroup.each(function(brushDef: BrushDef) {
                d3.select(this)
                    .selectAll(".overlay")
                    .style("pointer-events", function() {
                        return (
                            brushDef.id === thisMB.brushDefList.length - 1
                            && brushDef.brush !== undefined
                        ) 
                        ? "all"
                        : "none";
                    })
                    .on("click", function() {
                        thisMB.removeBrushes();
                    });
            });

            brushGroup.exit().remove();
        }

        private removeBrushes() {
            const brushSelections: BrushSelection[] = [];
            this.plot.setContCutoff(brushSelections);

            // Remove all brushes
            this.brushDefList = [];
            this.applyDataJoin();

            // Add new empty BrushDef
            this.addNewBrushDef();
            this.applyDataJoin();
            this.plot.spData.sendCutoffEvent(false);
        }

        initFrom(xyCutoffs: XYCutoff[] | null) {
            const thisMB = this;

            // Remove all Brushes
            thisMB.brushDefList = [];
            thisMB.applyDataJoin();

            if (xyCutoffs !== null) {
                // Add a new BrushDef for each given cutoffs
                xyCutoffs.forEach((xyCutoff: XYCutoff) => {
                    thisMB.addNewBrushDef(xyCutoff);
                    thisMB.applyDataJoin();
                });
            }

            // Add new empty BrushDef
            thisMB.addNewBrushDef();
            thisMB.applyDataJoin();
        }

        private updatePlotCutoffs() {
            const thisMB = this;
            const brushSelections: BrushSelection[] = [];

            this.brushDefList.forEach(brushDef => {
                const brushGroup = d3.select<SVGGElement, BrushDef>(thisMB.plot.bindto + " ." + this.brushClass(brushDef));
                const brushSelection = d3.brushSelection(
                    brushGroup.node() as SVGGElement
                ) as [[number, number], [number, number]];

                if (brushSelection !== null) {
                    brushSelections.push(brushSelection);
                }
            });

            this.plot.setContCutoff(brushSelections);
        }

        private updateBrushDefList() {
            // If our latest brush has a selection, that means we need to add a new empty BrushDef
            const lastBrushDef = this.brushDefList[this.brushDefList.length - 1];
            const lastBrushGroup = 
                d3.select<SVGGElement, BrushDef>(this.plot.bindto + " ." + this.brushClass(lastBrushDef));
            const lastBrushSelection = d3.brushSelection(
                lastBrushGroup.node() as SVGGElement
            );

            if (lastBrushSelection && lastBrushSelection[0] !== lastBrushSelection[1]) {
                this.addNewBrushDef();
            }

            // Always draw brushes
            this.applyDataJoin();
        }
    }