// eslint-disable-next-line no-unused-vars
namespace spm {
    export class BrushSlider {

        xOriented: boolean = false;

        scatterPlotMatrix: ScatterPlotMatrix;

        dimIndexScale: d3.ScalePoint<number> = d3.scalePoint();

        dimIndexScaleInvertFn: d3.ScaleQuantize<number> = d3.scaleQuantize<number>();

        sliderClass: string;

        constructor(scatterPlotMatrix: ScatterPlotMatrix, xOriented: boolean) {
            this.scatterPlotMatrix = scatterPlotMatrix;
            this.xOriented = xOriented;

            this.sliderClass = this.xOriented ? "xSlider" : "ySlider";

            d3.select(scatterPlotMatrix.bindto + " .MultiPlot svg").append("g")
                .attr("class", this.sliderClass);
        }

        update() {
            this.updateDimIndexScale();

            d3.select(`${this.scatterPlotMatrix.bindto} .${this.sliderClass} .axisGroup`).remove();
            d3.select(`${this.scatterPlotMatrix.bindto} .${this.sliderClass} .brushDim`).remove();

            if (this.xOriented) {
                this.buildChainGroup();
            }

            // Create the slider axis
            const axisGenerator = this.xOriented ? d3.axisBottom(this.dimIndexScale) : d3.axisRight(this.dimIndexScale);
            const axis = d3.select(`${this.scatterPlotMatrix.bindto} .${this.sliderClass}`).append("g")
                .attr("pointer-events", "none")
                .attr("class", "axisGroup")
                // Tick Values set to none to have no overlayed names
                .call(axisGenerator.tickSize(0).tickFormat(() => ""));

            const dx = this.xOriented ? ScatterPlotMatrix.margin.l : ScatterPlotMatrix.margin.l + ScatterPlotMatrix.margin.r + this.scatterPlotMatrix.width - 16;
            const dy = this.xOriented ? ScatterPlotMatrix.margin.t / 4.0 : ScatterPlotMatrix.margin.t;
            d3.select(`${this.scatterPlotMatrix.bindto} .${this.sliderClass}`)
                .attr("transform", `translate(${dx}, ${dy})`);

            this.createBrush();

            axis.append("line")
                .attr("class", "locatorLine")
                .style("display", "none")
                .attr("pointer-events", "none");

            // Adapt slider to dimensions
            d3.select<SVGGElement, BrushExtent>(`${this.scatterPlotMatrix.bindto} .${this.sliderClass} .brushDim`).call(
                this.buildBrushBehavior().move, 
                [
                    this.dimIndexScale(this.visibleDimIndex0()), 
                    this.dimIndexScale(this.visibleDimIndex0() + this.scatterPlotMatrix.visibleDimsCount - 1)
                ]
            );
        }

        private buildChainGroup() {
            const thisBS = this;
            
            d3.select(`${this.scatterPlotMatrix.bindto} .chainGroup`).remove();
            const chainGroup = d3.select(this.scatterPlotMatrix.bindto + " .MultiPlot svg").append("g")
                .attr("class", "chainGroup")
                .attr("transform", `translate(${ScatterPlotMatrix.margin.l + ScatterPlotMatrix.margin.r + this.scatterPlotMatrix.width - 16}, ${ScatterPlotMatrix.margin.t / 4.0})`)
                .on("mousedown", function() {
                    chainGroup.classed("mousedown", true);
                    d3.select(window).on("mouseup", function() { chainGroup.classed("mousedown", false); });
                })
                .on("click", function() {
                    thisBS.scatterPlotMatrix.brushSlidersLinked = !thisBS.scatterPlotMatrix.brushSlidersLinked;
                    chainGroup.select("path")
                        .attr("transform", `translate(0, ${thisBS.scatterPlotMatrix.brushSlidersLinked ? 0 : -2})`)
    
                    const begin = thisBS.scatterPlotMatrix.xVisibleDimIndex0;
                    const end = thisBS.scatterPlotMatrix.xVisibleDimIndex0 + thisBS.scatterPlotMatrix.visibleDimsCount - 1;
                    thisBS.scatterPlotMatrix.updateVisibleDimensions(begin, end, thisBS.xOriented);

                    thisBS.adjustOtherBrushSelection();
                });

            chainGroup.append("path")
                .attr("d", "M-3,0L-3,-6A3,3 0 0,1 3,-6L3,-3")
                .attr("transform", `translate(0, ${thisBS.scatterPlotMatrix.brushSlidersLinked ? 0 : -2})`)

            chainGroup.append("rect")
                .attr("x", -5)
                .attr("y", -2)
                .attr("width", 10)
                .attr("height", 9);
        }

        private updateDimIndexScale() {
            const spData = this.scatterPlotMatrix.spData;

            const size = this.xOriented ? this.scatterPlotMatrix.width : this.scatterPlotMatrix.height
            this.dimIndexScale
                .domain(d3.range(spData.dimensions.length))
                .range([0, size]);

            this.dimIndexScaleInvertFn
                .domain([0, size])
                .range(d3.range(spData.dimensions.length));
        }

        private centerBrush(
            indexCenter: number,
            moveBrush: boolean
        ) {
            const spData = this.scatterPlotMatrix.spData;
            const sizeDimVisible = this.scatterPlotMatrix.visibleDimsCount;

            let sizeLeft = Math.round((sizeDimVisible - 1) / 2.0);
            let sizeRight = sizeDimVisible - 1 - sizeLeft;

            if (indexCenter - sizeLeft < 0) {
                sizeRight = sizeRight + (sizeLeft - indexCenter);
                sizeLeft = indexCenter;
            }

            if (indexCenter + sizeRight > spData.dimensions.length - 1) {
                sizeLeft = sizeLeft + (indexCenter + sizeRight - spData.dimensions.length + 1);
                sizeRight = spData.dimensions.length - 1 - indexCenter;
            }

            const begin = indexCenter - sizeLeft;
            const end = indexCenter + sizeRight;

            if (
                begin !== this.visibleDimIndex0() || 
                end !== this.visibleDimIndex0() + this.scatterPlotMatrix.visibleDimsCount - 1
            ) {
                this.scatterPlotMatrix.updateVisibleDimensions(begin, end, this.xOriented);
        
                d3.select(this.scatterPlotMatrix.bindto + " .mspTooltip").style("display", "none");
            }

            if (moveBrush) {
                d3.select<SVGGElement, BrushExtent>(`${this.scatterPlotMatrix.bindto} .${this.sliderClass} .brushDim`).call(
                    this.buildBrushBehavior().move, 
                    [
                        this.dimIndexScale(begin), 
                        this.dimIndexScale(end)
                    ]
                );
            }
        }

        private mouseDown(mouse: [number, number]) {
            const dimIndex = this.dimIndexScaleInvertFn(mouse[this.xOriented ? 0 : 1]);
            if (dimIndex) {
                this.centerBrush(dimIndex, true);
                d3.event.stopPropagation();
            }
        }

        private mouseMove(mouse: [number, number]) {
            const dimIndex = this.dimIndexScaleInvertFn(mouse[this.xOriented ? 0 : 1]);
            if (dimIndex !== undefined) {
                const line = this.xOriented ? [[mouse[0], -8], [mouse[0], 8]] : [[-8, mouse[1]], [8, mouse[1]]];
                d3.select(`${this.scatterPlotMatrix.bindto} .${this.sliderClass} .locatorLine`)
                    .style("display", null)
                    .attr("x1", line[0][0])
                    .attr("y1", line[0][1])
                    .attr("x2", line[1][0])
                    .attr("y2", line[1][1])
            
                const mspDivNode = d3.select<HTMLElement, unknown>(this.scatterPlotMatrix.bindto + " .mspDiv").node();
                const parentBounds = (mspDivNode === null) ? null : mspDivNode.getBoundingClientRect();
                const xParent = (parentBounds === null) ? 0 : parentBounds.x;
                const yParent = (parentBounds === null) ? 0 : parentBounds.y;

                const overlayNode = d3.select<HTMLElement, unknown>(`${this.scatterPlotMatrix.bindto} .${this.sliderClass} .overlay`).node();
                const overlayBound = (overlayNode === null) ? null : overlayNode.getBoundingClientRect();
                const xOverlay = (overlayBound === null) ? 0 : overlayBound.x;
                const yOverlay = (overlayBound === null) ? 0 : overlayBound.y;

                d3.select(this.scatterPlotMatrix.bindto + " .mspTooltip").remove();

                const mspDiv = d3.select(this.scatterPlotMatrix.bindto + " .mspDiv")
                const dx = this.xOriented ? - xParent + mouse[0] + 15 : - xParent - 15;
                const dy = this.xOriented ? - yParent - 15 : - yParent + mouse[1] + 15;
                const tooltip = mspDiv.append("div")
                    .attr("class", "mspTooltip")
                    .style("display", "block")
                    .style("left", (xOverlay + dx) + "px")
                    .style("top", (yOverlay + dy) + "px");
                tooltip.append("div")
                    .html(this.scatterPlotMatrix.spData.columns[this.scatterPlotMatrix.spData.dimensions[dimIndex]].label);
            }
        }

        private mouseExit() {
            d3.select(`${this.scatterPlotMatrix.bindto} .${this.sliderClass} .locatorLine`).style("display", "none");
            d3.select(this.scatterPlotMatrix.bindto + " .mspTooltip").style("display", "none");
        }
        
        // eslint-disable-next-line max-lines-per-function
        private createBrush() {
            const thisBS = this;
            let inSelectionDrag: boolean;

            d3.select<SVGGElement, BrushExtent>(`${this.scatterPlotMatrix.bindto} .${this.sliderClass}`).append("g")
                .attr("class", "brushDim")
                .call(
                    this.buildBrushBehavior()
                        .handleSize(4)
                        .extent(this.xOriented
                            ? [
                                [0, -10],
                                [thisBS.scatterPlotMatrix.width, 10]
                            ]
                            : [
                                [-10, 0],
                                [10, thisBS.scatterPlotMatrix.height]
                            ]
                        )
                        .on("brush", function() {
                            const selection = d3.event.selection as [number, number];
                            if (inSelectionDrag) {
                                const brushCenter = (selection[0] + selection[1]) / 2.0;
                                const centerIndex = thisBS.dimIndexScaleInvertFn(brushCenter);
                                if (centerIndex) {
                                    thisBS.centerBrush(centerIndex, false);
                                }
                            } else {
                                const begin = thisBS.dimIndexScaleInvertFn(selection[0]);
                                const end = thisBS.dimIndexScaleInvertFn(selection[1]);
                                if (
                                    begin !== thisBS.visibleDimIndex0() || 
                                    end !== thisBS.visibleDimIndex0() + thisBS.scatterPlotMatrix.visibleDimsCount - 1
                                ) {
                                    thisBS.scatterPlotMatrix.updateVisibleDimensions(begin, end, thisBS.xOriented);
                                }
                            }
                            thisBS.adjustOtherBrushSelection();
                        })
                        .on("end", function() {
                            inSelectionDrag = false;
                            thisBS.adjustBrushSelection();
                            thisBS.adjustOtherBrushSelection();
                        })
                )
                .call(g => g.select(".overlay")
                        // @ts-ignore
                        .on("mousedown touchstart", function() { thisBS.mouseDown(d3.mouse(this)); })
                        // @ts-ignore
                        .on("mousemove", function() { thisBS.mouseMove(d3.mouse(this)); })
                        // @ts-ignore
                        .on("mouseout", function() { thisBS.mouseExit(d3.mouse(this)); })
                )
                .call(g => g.select(".selection")
                        .on("mousedown", function() { inSelectionDrag = true; })
                        .on("mouseup", function() { inSelectionDrag = false; })
                );
        }

        private adjustBrushSelection() {
            // Adjust brush selection (to make it corresponds to the limits of the bands associated to each column)
            d3.select<SVGGElement, BrushExtent>(`${this.scatterPlotMatrix.bindto} .${this.sliderClass} .brushDim`).call(
                this.buildBrushBehavior().move, 
                [
                    this.dimIndexScale(this.visibleDimIndex0()), 
                    this.dimIndexScale(this.visibleDimIndex0() + this.scatterPlotMatrix.visibleDimsCount - 1)
                ]
            );
        }

        private adjustOtherBrushSelection() {
            // Adjust selection of the other brush
            const otherVisibleDimIndex = this.xOriented ? this.scatterPlotMatrix.yVisibleDimIndex0 : this.scatterPlotMatrix.xVisibleDimIndex0;
            const otherBrushBehavior = this.xOriented ? d3.brushY<BrushExtent>() : d3.brushX<BrushExtent>();
            const otherSlideClass = this.xOriented ? "ySlider" : "xSlider";
            d3.select<SVGGElement, BrushExtent>(`${this.scatterPlotMatrix.bindto} .${otherSlideClass} .brushDim`).call(
                otherBrushBehavior.move, 
                [
                    this.dimIndexScale(this.scatterPlotMatrix.brushSlidersLinked ? this.visibleDimIndex0() : otherVisibleDimIndex), 
                    this.dimIndexScale(otherVisibleDimIndex + this.scatterPlotMatrix.visibleDimsCount - 1)
                ]
            );
        }

        // private equals(array1: Array<any>, array2: Array<any>) {
        //     return array1.length === array2.length && array1.every((value, index) => value === array2[index]);
        // }

        private visibleDimIndex0() {
            return this.xOriented ? this.scatterPlotMatrix.xVisibleDimIndex0 : this.scatterPlotMatrix.yVisibleDimIndex0;
        }

        private buildBrushBehavior() {
            return this.xOriented ? d3.brushX<BrushExtent>() : d3.brushY<BrushExtent>();
        }
    }

    type BrushExtent = [number, number];
}