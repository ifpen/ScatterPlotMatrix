// eslint-disable-next-line no-unused-vars
namespace spm {
    export class BrushSlider {

        scatterPlotMatrix: ScatterPlotMatrix;

        xScaleVisibleDimension: d3.ScalePoint<string> = d3.scalePoint();

        xScaleDimension: d3.ScalePoint<string> = d3.scalePoint();

        xScaleDimensionInvertFn: d3.ScaleQuantize<string> = d3.scaleQuantize<string>();

        constructor(scatterPlotMatrix: ScatterPlotMatrix) {
            this.scatterPlotMatrix = scatterPlotMatrix;

            d3.select(scatterPlotMatrix.bindto + " .MultiPlot svg").append("g")
                .attr("class", "slider")
                .attr("transform", `translate(${ScatterPlotMatrix.margin.l}, ${ScatterPlotMatrix.margin.t / 4.0})`);
        }

        update() {
            this.buildXScale();

            d3.select(this.scatterPlotMatrix.bindto + " .slider .axisGroup").remove();
            d3.select(this.scatterPlotMatrix.bindto + " .slider .brushDim").remove();

            // Create the slider axis
            const axis = d3.select(this.scatterPlotMatrix.bindto + " .slider").append("g")
                .attr("pointer-events", "none")
                .attr("class", "axisGroup")
                // Tick Values set to none to have no overlayed names
                .call(d3.axisBottom(this.xScaleDimension).tickSize(0).tickFormat(() => ""));

            this.createBrush();

            axis.append("line")
                .attr("class", "locatorLine")
                .attr("x1", 50)
                .attr("y1", -8)
                .attr("x2", 50)
                .attr("y2", 8)
                .style("display", "none")
                .attr("pointer-events", "none");

            // Adapt slider to dimensions
            d3.select<SVGGElement, BrushExtent>(this.scatterPlotMatrix.bindto + " .brushDim").call(
                d3.brushX<BrushExtent>().move, 
                [0, this.xScaleDimension(this.scatterPlotMatrix.visibleDimensions[this.scatterPlotMatrix.visibleDimensions.length - 1])]
            );
        }

        private buildXScale() {
            const spData = this.scatterPlotMatrix.spData;
            this.xScaleVisibleDimension
                .domain(this.scatterPlotMatrix.visibleDimensions)
                .range([0, this.scatterPlotMatrix.width])
                .padding(1);

            this.xScaleDimension
                .domain(spData.dimensions)
                .range([0, this.scatterPlotMatrix.width]);

            this.xScaleDimensionInvertFn
                .domain([0, this.scatterPlotMatrix.width])
                .range(spData.dimensions);
        }

        private centerBrush(
            dimensionCenter: string,
            moveBrush: boolean
        ) {
            const spData = this.scatterPlotMatrix.spData;
            const sizeDimVisible = this.scatterPlotMatrix.visibleDimensions.length;

            let sizeLeft = Math.round((sizeDimVisible - 1) / 2.0);
            let sizeRight = sizeDimVisible - 1 - sizeLeft;

            const indexCenter = spData.dimensions.indexOf(dimensionCenter);

            if (indexCenter - sizeLeft < 0) {
                sizeRight = sizeRight + (sizeLeft - indexCenter);
                sizeLeft = indexCenter;
            }

            if (indexCenter + sizeRight > spData.dimensions.length - 1) {
                sizeLeft = sizeLeft + (indexCenter + sizeRight - spData.dimensions.length + 1);
                sizeRight = spData.dimensions.length - 1 - indexCenter;
            }

            const dim1 = spData.dimensions[indexCenter - sizeLeft];
            const dim2 = spData.dimensions[indexCenter + sizeRight];

            if (
                dim1 !== this.scatterPlotMatrix.visibleDimensions[0] || 
                dim2 !== this.scatterPlotMatrix.visibleDimensions[this.scatterPlotMatrix.visibleDimensions.length - 1]
            ) {
                this.updateVisibleDimensions(dim1, dim2);
                this.buildXScale();
                this.scatterPlotMatrix.dimChanged();
        
                d3.select(this.scatterPlotMatrix.bindto + " .mspTooltip").style("display", "none");
            }

            if (moveBrush) {
                d3.select<SVGGElement, BrushExtent>(this.scatterPlotMatrix.bindto + " .brushDim").call(
                    d3.brushX<BrushExtent>().move, 
                    [this.xScaleDimension(dim1), this.xScaleDimension(dim2)]
                );
            }
        }

        private mouseDown(mouse: [number, number]) {
            const dim = this.xScaleDimensionInvertFn(mouse[0]);
            if (dim) {
                this.centerBrush(dim, true);
                d3.event.stopPropagation();
            }
        }

        private mouseMove(mouse: [number, number]) {
            const dim = this.xScaleDimensionInvertFn(mouse[0]);
            if (dim) {
                d3.select(this.scatterPlotMatrix.bindto + " .locatorLine")
                    .style("display", null)
                    .attr("x1", mouse[0])
                    .attr("x2", mouse[0]);
        
                const mspDivNode = d3.select<HTMLElement, unknown>(this.scatterPlotMatrix.bindto + " .mspDiv").node();
                const parentBounds = (mspDivNode === null) ? null : mspDivNode.getBoundingClientRect();
                const xParent = (parentBounds === null) ? 0 : parentBounds.x;
                const yParent = (parentBounds === null) ? 0 : parentBounds.y;

                const overlayNode = d3.select<HTMLElement, unknown>(this.scatterPlotMatrix.bindto + " .slider .overlay").node();
                const overlayBound = (overlayNode === null) ? null : overlayNode.getBoundingClientRect();
                const xOverlay = (overlayBound === null) ? 0 : overlayBound.x;
                const yOverlay = (overlayBound === null) ? 0 : overlayBound.y;

                d3.select(this.scatterPlotMatrix.bindto + " .mspTooltip").remove();

                const mspDiv = d3.select(this.scatterPlotMatrix.bindto + " .mspDiv")
                const tooltip = mspDiv.append("div")
                    .attr("class", "mspTooltip")
                    .style("display", "block")
                    .style("left", (xOverlay - xParent + mouse[0] + 15) + "px")
                    .style("top", (yOverlay - yParent - 15) + "px");
                tooltip.append("div")
                    .html(this.scatterPlotMatrix.spData.columns[dim].label);
            }
        }

        private mouseExit() {
            d3.select(this.scatterPlotMatrix.bindto + " .locatorLine").style("display", "none");
            d3.select(this.scatterPlotMatrix.bindto + " .mspTooltip").style("display", "none");
        }
        
        private createBrush() {
            const thisBrushSlider = this;
            let inSelectionDrag: boolean;

            d3.select(this.scatterPlotMatrix.bindto + " .slider").append("g")
                .attr("class", "brushDim")
                .call(
                    d3.brushX()
                        .handleSize(4)
                        .extent([
                            [0, -10],
                            [thisBrushSlider.scatterPlotMatrix.width, 10]
                        ])
                        .on("brush", function() {
                            const selection = d3.event.selection;
                            const select = selection.map(
                                thisBrushSlider.xScaleDimensionInvertFn
                            );
                            if (inSelectionDrag) {
                                const brushCenter = (selection[0] + selection[1]) / 2.0;
                                const dim = thisBrushSlider.xScaleDimensionInvertFn(brushCenter);
                                if (dim) {
                                    thisBrushSlider.centerBrush(dim, false);
                                }
                            } else {
                                if (
                                    select[0] !== thisBrushSlider.scatterPlotMatrix.visibleDimensions[0] || 
                                    select[1] !== thisBrushSlider.scatterPlotMatrix.visibleDimensions[thisBrushSlider.scatterPlotMatrix.visibleDimensions.length - 1]
                                ) {
                                    thisBrushSlider.updateVisibleDimensions(select[0], select[1]);
                                    thisBrushSlider.buildXScale();
                                    thisBrushSlider.scatterPlotMatrix.tilesNumberChanged();
                                }
                            }
                        })
                        .on("end", function() {
                            inSelectionDrag = false;
                        })
                )
                .call(g => g.select(".overlay")
                        // @ts-ignore
                        .on("mousedown touchstart", function() { thisBrushSlider.mouseDown(d3.mouse(this)); })
                        // @ts-ignore
                        .on("mousemove", function() { thisBrushSlider.mouseMove(d3.mouse(this)); })
                        // @ts-ignore
                        .on("mouseout", function() { thisBrushSlider.mouseExit(d3.mouse(this)); })
                )
                .call(g => g.select(".selection")
                        .on("mousedown", function() { inSelectionDrag = true; })
                        .on("mouseup", function() { inSelectionDrag = false; })
                );
        }

        // private equals(array1: Array<any>, array2: Array<any>) {
        //     return array1.length === array2.length && array1.every((value, index) => value === array2[index]);
        // }

        private updateVisibleDimensions(dim1: string, dim2: string) {
            const spData = this.scatterPlotMatrix.spData;

            // Dimension with extent are Always Visible
            const toKeep: string[] = []/*scatterPlotMatrix.spData.dimensions
                .filter(dim => scatterPlotMatrix.spData.columns[dim].rowFilter.hasFilters())*/;

            const begin = spData.dimensions.indexOf(dim1);
            const end = spData.dimensions.indexOf(dim2);

            if (begin >= 0 && end >= 0) {
                // Care about slice method which dont take the end item
                const requested = spData.dimensions.slice(begin, end + 1);
                const toKeepBefore = toKeep.filter(
                    dim => spData.dimensions.indexOf(dim) < begin
                );
                const toKeepAfter = toKeep.filter(
                    dim => spData.dimensions.indexOf(dim) > end
                );
                const requestedAndToKeep = toKeepBefore
                    .concat(requested)
                    .concat(toKeepAfter);

                // Remove elements in order to have the good lenght but not element that are selected
                const removableRequested = requested.filter(
                    dim => !toKeep.includes(dim)
                );

                const removableRequestedBefore = removableRequested.splice(
                    0,
                    toKeepBefore.length
                );
                const removableRequestedAfter = removableRequested.splice(
                    -toKeepAfter.length,
                    toKeepAfter.length
                );

                this.scatterPlotMatrix.visibleDimensions = requestedAndToKeep.filter(
                    dim =>
                        !removableRequestedBefore.includes(dim) &&
                        !removableRequestedAfter.includes(dim)
                );
            }
        }
    }

    type BrushExtent = [number, number];
}