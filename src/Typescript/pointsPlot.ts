import * as d3 from "d3";
import { ScatterPlot } from "./scatterPlot";
import { Row, SpConst } from "./spConst";

    export class PointsPlot {
        scatterPlot: ScatterPlot;

        constructor(scatterPlot: ScatterPlot) {
            this.scatterPlot = scatterPlot;
        }

        // eslint-disable-next-line max-lines-per-function
        public mouseover(row: Row, i: number, scatterPlotList: ScatterPlot[]) {
            if (this.scatterPlot.mouseMode !== SpConst.tooltipMouse.key) {
                return;
            }

            const tooltipTitle = this.scatterPlot.spData.rowLabels
                ? this.scatterPlot.spData.rowLabels[i]
                : "Point " + (i + 1);
            const tooltipLocation = this.tooltipLocation();
            d3.select(this.scatterPlot.bindto + " .mspTooltip").remove();
            const mspDiv = d3.select(this.scatterPlot.bindto + " .mspDiv")
            const tooltip = mspDiv.append("div")
                .attr("class", "mspTooltip")
                .style("display", "block")
                .style("left", tooltipLocation[0] + "px")
                .style("top", tooltipLocation[1] + "px");
            tooltip.append("div")
                .attr("class", "pointIndex title")
                .html(tooltipTitle);

            const xDimSet = new Set(scatterPlotList.map(sp => sp.xColumn.dim));
            const yDimSet = new Set(scatterPlotList.map(sp => sp.yColumn.dim));
            const dimsToPrint = this.scatterPlot.spData.dimensions.filter(dim => xDimSet.has(dim) || yDimSet.has(dim));
            if (this.scatterPlot.zColumn !== null && this.scatterPlot.zColumn.categories && !dimsToPrint.includes(this.scatterPlot.zColumn.dim)) {
                dimsToPrint.push(this.scatterPlot.zColumn.dim);
            }
            dimsToPrint.forEach(dim => {
                const column = this.scatterPlot.spData.columns[dim];
                if (this.scatterPlot.zColumn !== null && this.scatterPlot.zColumn.categories && dim === this.scatterPlot.zColumn.dim) {
                    const catIndex = row[this.scatterPlot.zColumn.dim];
                    const category = this.scatterPlot.zColumn.categories[catIndex];
                    const coloringHtml = `<span class='swatch' style='background:${this.scatterPlot.pointColor(row)}'>&nbsp;</span>`;
                    const axisName = (dim === this.scatterPlot.xColumn.dim || dim === this.scatterPlot.yColumn.dim)
                      ? "axisName"
                      : "zAxisName";
                    tooltip.append("div")
                        .html(`<span class="${axisName}">${this.scatterPlot.zColumn.labelText()}</span> ${coloringHtml}&nbsp;: ${PointsPlot.brIze(category)}`);
                }
                else if (dim === this.scatterPlot.xColumn.dim) {
                    tooltip.append("div")
                      .html(`<span class="axisName">${column.labelText()}</span>: <span class="xValue">${column.formatedRowValue(row)}</span>`);
                }
                else if (dim === this.scatterPlot.yColumn.dim) {
                    tooltip.append("div")
                      .html(`<span class="axisName">${column.labelText()}</span>: <span class="yValue">${column.formatedRowValue(row)}</span>`);
                }
                else {
                    tooltip.append("div")
                      .html(`${column.labelText()}: ${column.formatedRowValue(row)}`);
                }
            });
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

        public mouseout() {
            if (this.scatterPlot.mouseMode !== SpConst.tooltipMouse.key) {
                return;
            }
            d3.select(this.scatterPlot.bindto + " .mspTooltip").style("display", "none");
        }

        private addAlpha(color: string) {
            const d3Color = d3.color(color);
            if (d3Color) {
                d3Color.opacity = this.scatterPlot.style.plotProperties.point.alpha;
                return d3Color.toString();
            }
            return color;
        }

        public drawCanvas(picking: boolean) {
            const canvasSelector = this.scatterPlot.canvasSelector(picking);
            const canvasNode = d3.select<HTMLCanvasElement, unknown>(canvasSelector).node();
            if (!canvasNode) {
                console.error("canvasNode is null for:", canvasSelector)
                return;
            }

            const context2d = canvasNode.getContext("2d", { willReadFrequently: true });
            if (!context2d) {
                console.error("context2d is null")
                return;
            }

            const thisPlot = this;

            const xScaleRange = this.scatterPlot.xScale.range();
            const yScaleRange = this.scatterPlot.yScale.range();
            const xPlot = -xScaleRange[0];
            const yPlot = -yScaleRange[1];
            
            // First, draw points which are not selected by brushes
            this.scatterPlot.spData.sampleData
                .forEach(function (row, i) {
                    if (!thisPlot.scatterPlot.spData.cutRows[i]) {
                        if (picking) {
                            thisPlot.drawPickingPoint(row, i, xPlot, yPlot, context2d);
                        }
                        else {
                            thisPlot.drawPoint(row, i, xPlot, yPlot, context2d, true);
                        }
                    }
                });

            // Second, draw points which are selected by brushes
            this.scatterPlot.spData.sampleData
                .forEach(function (row, i) {
                    if (thisPlot.scatterPlot.spData.cutRows[i]) {
                        if (picking) {
                            thisPlot.drawPickingPoint(row, i, xPlot, yPlot, context2d);
                        }
                        else {
                            thisPlot.drawPoint(row, i, xPlot, yPlot, context2d, false);
                        }
                    }
                });
        }

        private drawPoint(row: Row, rowIndex: number, xPlot: number, yPlot: number, context2d: CanvasRenderingContext2D, useWatermark: boolean) {
            const cx = this.scatterPlot.cx(row, rowIndex) + xPlot;
            const cy = this.scatterPlot.cy(row, rowIndex) + yPlot;
            const r = this.scatterPlot.style.plotProperties.point.radius;

            context2d.beginPath();
            context2d.arc(cx, cy, r, 0, 2 * Math.PI, false);
            context2d.fillStyle = useWatermark 
                ? this.scatterPlot.style.plotProperties.watermarkColor
                : this.addAlpha(this.scatterPlot.pointColor(row));
            context2d.fill();
        }

        private drawPickingPoint(row: Row, rowIndex: number, xPlot: number, yPlot: number, context2d: CanvasRenderingContext2D) {
            const size = 2 * this.scatterPlot.style.plotProperties.point.radius;
            const x = Math.round(this.scatterPlot.cx(row, rowIndex) + xPlot - this.scatterPlot.style.plotProperties.point.radius);
            const y = Math.round(this.scatterPlot.cy(row, rowIndex) + yPlot - this.scatterPlot.style.plotProperties.point.radius);

            context2d.beginPath();
            context2d.rect(x, y, size, size);
            context2d.fillStyle = PointsPlot.pickingColor(rowIndex);
            context2d.fill();
        }

        private static pickingColor(dataIndex: number) {
            const hex = "00000" + dataIndex.toString(16);
            const pickingColor = "#" + hex.substring(hex.length - 6);
            return pickingColor;
        }

    }