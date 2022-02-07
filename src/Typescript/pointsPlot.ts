// eslint-disable-next-line no-unused-vars
namespace spm {
    export class PointsPlot {
        scatterPlot: ScatterPlot;

        constructor(scatterPlot: ScatterPlot) {
            this.scatterPlot = scatterPlot;
        }

        public mouseover(row: Row, i: number) {
            if (this.scatterPlot.mouseMode !== SpConst.tooltipMouse.key) {
                return;
            }

            const tooltipTitle = this.scatterPlot.spData.rowLabels
                ? this.scatterPlot.spData.rowLabels[i]
                : "Point " + (i + 1);
            d3.select(this.scatterPlot.bindto + " .mspTooltip").remove();
            const mspDiv = d3.select(this.scatterPlot.bindto + " .mspDiv")
            const tooltip = mspDiv.append("div")
                .attr("class", "mspTooltip")
                .style("display", "block")
                .style("left", (this.scatterPlot.xPlot + this.cx(row, i) + 10) + "px")
                .style("top", (this.scatterPlot.yPlot + this.cy(row, i) + 10) + "px");
            tooltip.append("div")
                .attr("class", "pointIndex title")
                .html(tooltipTitle);
            tooltip.append("div")
                .html(`<span class="xName">${this.scatterPlot.xColumn.labelText()}</span>: <span class="xValue">${this.scatterPlot.xColumn.formatedRowValue(row)}</span>`);
            tooltip.append("div")
                .html(`<span class="yName">${this.scatterPlot.yColumn.labelText()}</span>: <span class="yValue">${this.scatterPlot.yColumn.formatedRowValue(row)}</span>`);
            if (this.scatterPlot.zColumn !== null) {
                tooltip.append("div")
                    .attr("class", "zTooltip")
                    .html(`<span class="zName">${this.scatterPlot.zColumn.labelText()}</span>: <span class="zValue">${this.scatterPlot.zColumn.formatedRowValue(row)}</span>`);
            }
        }

        public mouseout() {
            if (this.scatterPlot.mouseMode !== SpConst.tooltipMouse.key) {
                return;
            }
            d3.select(this.scatterPlot.bindto + " .mspTooltip").style("display", "none");
        }

        private cx(row: Row, i: number) {
            const cx = (this.scatterPlot.xColumn.categories === null)
                ? this.scatterPlot.xScale(row[this.scatterPlot.xColumn.dim])
                : this.scatterPlot.xScale(row[this.scatterPlot.xColumn.dim] + this.scatterPlot.spData.jitterXValues[i]);

            return typeof cx === "undefined" ? NaN : cx;
        }

        private cy(row: Row, i: number) {
            const cy = (this.scatterPlot.yColumn.categories === null)
                ? this.scatterPlot.yScale(row[this.scatterPlot.yColumn.dim])
                : this.scatterPlot.yScale(row[this.scatterPlot.yColumn.dim] + this.scatterPlot.spData.jitterYValues[i]);
            return typeof cy === "undefined" ? NaN : cy;
        }

        private pointColor(row: Row) {
            if (this.scatterPlot.zColumn !== null) {
                const pointColor = (this.scatterPlot.zColumn.categories === null)
                    ? this.scatterPlot.contColorScale(row[this.scatterPlot.zColumn.dim])
                    : this.scatterPlot.catColorScale(row[this.scatterPlot.zColumn.dim]);

                if (typeof pointColor !== "undefined") {
                    return pointColor
                }
            }
            return this.scatterPlot.style.plotProperties.noCatColor;
        }

        private addAlpha(color: string) {
            const d3Color = d3.color(color);
            if (d3Color) {
                d3Color.opacity = this.scatterPlot.style.plotProperties.point.alpha;
                return d3Color.toString();
            }
            return color;
        }

        public drawCanvas(
            picking: boolean,
            plotSelection?: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            if (picking) {
                this.drawPCanvas();
            }
            else {
                this.drawDCanvas(plotSelection);
            }
        }

        // eslint-disable-next-line max-lines-per-function
        private drawDCanvas(
            plotSelection?: d3.Selection<SVGGElement, ScatterPlot, d3.BaseType, unknown>
        ) {
            const canvasSelector = this.scatterPlot.canvasSelector(false);
            const canvasNode = d3.select<HTMLCanvasElement, unknown>(canvasSelector).node();
            if (!canvasNode) {
                console.error("canvasNode is null for:", canvasSelector)
                return;
            }

            const context2d = canvasNode.getContext("2d");
            if (!context2d) {
                console.error("context2d is null")
                return;
            }

            const thisPlot = this;

            const xScaleRange = this.scatterPlot.xScale.range();
            const yScaleRange = this.scatterPlot.yScale.range();
            const xPlot = -xScaleRange[0];
            const yPlot = -yScaleRange[1];
            
            this.scatterPlot.spData.sampleData
                .filter((_row, i) => !this.scatterPlot.spData.cutRows[i])
                .forEach(function (row, i) {
                    const cx = thisPlot.cx(row, i) + xPlot;
                    const cy = thisPlot.cy(row, i) + yPlot;
                    const r = thisPlot.scatterPlot.style.plotProperties.point.radius;

                    context2d.beginPath();
                    context2d.arc(cx, cy, r, 0, 2 * Math.PI, false);
                    context2d.fillStyle = thisPlot.scatterPlot.style.plotProperties.watermarkColor;
                    context2d.fill();
                });

            this.scatterPlot.spData.sampleData
                .filter((_row, i) => this.scatterPlot.spData.cutRows[i])
                .forEach(function (row, i) {
                    const cx = thisPlot.cx(row, i) + xPlot;
                    const cy = thisPlot.cy(row, i) + yPlot;
                    const r = thisPlot.scatterPlot.style.plotProperties.point.radius;

                    context2d.beginPath();
                    context2d.arc(cx, cy, r, 0, 2 * Math.PI, false);
                    context2d.fillStyle = thisPlot.addAlpha(thisPlot.pointColor(row));
                    context2d.fill();
                });

            const selection = this.scatterPlot.plotSelection(plotSelection)
                .selectAll(".selection");
            if (!selection.empty() && selection.style("display") !== "none") {
                const x = +selection.attr("x");
                const y = +selection.attr("y");
                const w = +selection.attr("width");
                const h = +selection.attr("heigth");

                context2d.beginPath();
                context2d.rect(x, y, w, h);
                context2d.fillStyle = "#777";
                context2d.strokeStyle = "#fff";
                context2d.fill();
            }

            const i = this.scatterPlot.spData.getHlPoint();
            if (i !== null) {
                const row = this.scatterPlot.spData.sampleData[i];

                const cx = thisPlot.cx(row, i) + xPlot;
                const cy = thisPlot.cy(row, i) + yPlot;
                const r = 2 * thisPlot.scatterPlot.style.plotProperties.point.radius;

                context2d.beginPath();
                context2d.arc(cx, cy, r, 0, 2 * Math.PI, false);
                const fill = d3.color(thisPlot.pointColor(row));
                context2d.fillStyle = fill ? fill.darker(5).toString() : "black";
                context2d.fill();
            }
        }

        // eslint-disable-next-line max-lines-per-function
        private drawPCanvas() {
            const canvasSelector = this.scatterPlot.canvasSelector(true);
            const canvasNode = d3.select<HTMLCanvasElement, unknown>(canvasSelector).node();
            if (!canvasNode) {
                console.error("canvasNode is null for:", canvasSelector)
                return;
            }

            const context2d = canvasNode.getContext("2d");
            if (!context2d) {
                console.error("context2d is null")
                return;
            }

            const thisPlot = this;

            const xScaleRange = this.scatterPlot.xScale.range();
            const yScaleRange = this.scatterPlot.yScale.range();
            const xPlot = -xScaleRange[0];
            const yPlot = -yScaleRange[1];
            
            this.scatterPlot.spData.sampleData
                .forEach(function (row, i) {
                    if (thisPlot.scatterPlot.spData.cutRows[i]) {
                        return;
                    }
                    const size = 2 * thisPlot.scatterPlot.style.plotProperties.point.radius;
                    const x = Math.round(thisPlot.cx(row, i) + xPlot - thisPlot.scatterPlot.style.plotProperties.point.radius);
                    const y = Math.round(thisPlot.cy(row, i) + yPlot - thisPlot.scatterPlot.style.plotProperties.point.radius);

                    context2d.beginPath();
                    context2d.rect(x, y, size, size);
                    context2d.fillStyle = PointsPlot.pickingColor(i);
                    context2d.fill();
                });

            this.scatterPlot.spData.sampleData
                .forEach(function (row, i) {
                    if (!thisPlot.scatterPlot.spData.cutRows[i]) {
                        return;
                    }
                    const size = 2 * thisPlot.scatterPlot.style.plotProperties.point.radius;
                    const x = Math.round(thisPlot.cx(row, i) + xPlot - thisPlot.scatterPlot.style.plotProperties.point.radius);
                    const y = Math.round(thisPlot.cy(row, i) + yPlot - thisPlot.scatterPlot.style.plotProperties.point.radius);

                    context2d.beginPath();
                    context2d.rect(x, y, size, size);
                    context2d.fillStyle = PointsPlot.pickingColor(i);
                    context2d.fill();
                });
        }

        private static pickingColor(dataIndex: number) {
            const hex = "00000" + dataIndex.toString(16);
            const pickingColor = "#" + hex.substring(hex.length - 6);
            return pickingColor;
        }

    }
}