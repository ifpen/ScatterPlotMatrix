// eslint-disable-next-line no-unused-vars
namespace spm {
    export class CorrPlot {
        
        static readonly CIRCLES_REP: string = "Circles";

        static readonly TEXT_REP: string = "Text";

        static readonly ABS_TEXT_REP: string = "AbsText";

        static readonly padding = { r: 10, t: 10 };
        // static readonly padding = { l: 30, r: 10, b: 30, t: 10 };

        bindto: string;

        spData: SpData;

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

        corrCsId: string;

        categoricalCsId: string;

        axisVisibility = { xTitle: true, xValues: true, yTitle: true, yValues: true };

        catColorScale: d3.ScaleOrdinal<number, string>;

        repType = CorrPlot.CIRCLES_REP;

        style: Style;

        constructor(spData: SpData, config: PlotConfig) {
            this.spData = spData;

            this.bindto = config.bindto;
            this.index = config.index;
            this.xColumn = spData.columns[spData.dimensions[0]];
            this.yColumn = spData.columns[spData.dimensions[0]];
            this.zColumn = null;
            this.row = config.row;
            this.col = config.col;
            this.corrCsId = config.corrPlotCsId;
            this.categoricalCsId = config.categoricalCsId;
            this.axisVisibility = config.axisVisibility;
            this.repType = config.corrPlotType;
            this.style = config.style;

            this.catColorScale = SpConst.CATEGORIAL_CS[this.categoricalCsId];
        }

        setXColumn(column: Column) {
            this.xColumn = column;
        }

        setYColumn(column: Column) {
            this.yColumn = column;
        }

        setZColumn(column: Column | null) {
            this.zColumn = column;
        }

        formatXValue(value: number | { valueOf(): number; }) {
            return this.xColumn.formatedValue(value);
        }

        formatYValue(value: number | { valueOf(): number; }) {
            return this.yColumn.formatedValue(value);
        }

        formatZValue(value: number | { valueOf(): number; }) {
            return this.zColumn === null ? "No Z axis" : this.zColumn.formatedValue(value);
        }

        // eslint-disable-next-line max-lines-per-function
        draw(updateType: UpdateType) {
            const thisPlot = this;

            this.updateZScale();

            const plotSelection = this.plotSelection();

            plotSelection.select(".corrPlotArea").remove();

            const areaSelection = plotSelection.append("g")
                .attr("class", "corrPlotArea")
                .attr("transform", "translate(0," + CorrPlot.padding.t + ")");

            const cpBorder = areaSelection.append("rect")
                .attr("class", "cpBorder")
                .attr("width", this.width - CorrPlot.padding.r)
                .attr("height", this.height - CorrPlot.padding.t)
                .on("mouseover", function() {
                    thisPlot.spData.dispatch.call(SpData.HL_GRAPH_EVENT, undefined, thisPlot);
                })
                .on("mouseout", function() {
                    const coord = d3.mouse(this);
                    if (coord[0] < 0 || coord[0] > thisPlot.width 
                    || coord[1] < 0 || coord[0] > thisPlot.width) {
                        thisPlot.spData.dispatch.call(SpData.HL_GRAPH_EVENT, undefined, null);
                    }
                })

            if (this.xColumn.categories === null && this.yColumn.categories === null) {
                if (this.repType === CorrPlot.CIRCLES_REP) {
                    this.drawCCTreemap(updateType, areaSelection);

                }
                else {
                    this.drawCorrValues(updateType, areaSelection);
                    cpBorder.classed("cpNaBorder", true);
                }
            }
            else {
                this.drawNA(updateType, areaSelection);
                cpBorder.classed("cpNaBorder", true);
            }

            // Compute 'xPlot' and 'yPlot' (useful for canvas)
            const mspDivNode = d3.select<HTMLElement, unknown>(this.bindto + " .mspDiv").node();
            const parentBounds = (mspDivNode === null) ? null : mspDivNode.getBoundingClientRect();
            const xParent = (parentBounds === null) ? 0 : parentBounds.x;
            const yParent = (parentBounds === null) ? 0 : parentBounds.y;

            const spRectNode = cpBorder.node();
            const spRectBounds = (spRectNode === null) ? null : spRectNode.getBoundingClientRect();
            const xSpRect = (spRectBounds === null) ? 0 : spRectBounds.x;
            const ySpRect = (spRectBounds === null) ? 0 : spRectBounds.y;

            this.xPlot = xSpRect - xParent;
            this.yPlot = ySpRect - yParent;
        }

        hlGraph(highlight: boolean) {
            const plotSelection = this.plotSelection();
            if (this.xColumn.categories === null && this.yColumn.categories === null) {
                plotSelection.select(".cpBorder")
                    .classed("hlGraph", highlight);
                // plotSelection.select("circle.Root")
                //     .classed("hlGraph", highlight);
            }
            else {
                plotSelection.select(".cpBorder")
                    .classed("hlGraph", highlight);
            }
        }

        plotSelection(plotSelection?: d3.Selection<SVGGElement, CorrPlot, d3.BaseType, unknown>) {
            if (plotSelection) {
                return plotSelection;
            }
            const thisPlot = this;

            const mspGroup = d3.select(this.bindto + " .mspGroup");
            return mspGroup.selectAll<SVGGElement, CorrPlot>(".corrPlot")
                .filter(function (plot) {
                    return plot.row === thisPlot.row && plot.col === thisPlot.col;
                });
        }

        // eslint-disable-next-line max-lines-per-function
        private drawCCTreemap(
            _updateType: UpdateType,
            areaSelection: d3.Selection<SVGGElement, CorrPlot, d3.BaseType, unknown>
        ) {
            const thisPlot = this;

            const corrValues = this.corrValues();

            const packLayout = d3.pack()
                .size([this.width - CorrPlot.padding.r, this.height - CorrPlot.padding.t])
                .padding(2)

            const rootNode = d3.hierarchy(corrValues)

            rootNode.sum(function (_cv) {
                return 1;
            });

            packLayout(rootNode);

            const categoriesCount = (this.zColumn !== null && this.zColumn.categories) ? this.zColumn.categories.length : 0;
            
            // Draw circles which represent correlation values (values between 0 and 1)
            areaSelection
                .selectAll<SVGCircleElement, d3.HierarchyNode<CorrValues>>("circle.corrValues")
                .data(rootNode.descendants())
                .enter()
                .filter(node => categoriesCount !== 0 || node.data.clazz !== "Root")
                .append("circle")
                .style("pointer-events", "none")
                .attr("class", node => "corrValues " + node.data.clazz)
                .attr("cx", node => {
                    // @ts-ignore - x property added by 'd3.pack'
                    const cx = node.x;
                    if (isNaN(cx)) {
                        if (node.data.keptCount > 1) {
                            console.error(`corrPlot (${thisPlot.col}, ${thisPlot.row}), cx is NaN (data '${node.data.label}' has ${node.data.keptCount} kept values)`);
                        }
                        return 0;
                    }
                    return cx;
                })
                .attr("cy", node => {
                    // @ts-ignore - x property added by 'd3.pack'
                    const cy = node.y;
                    if (isNaN(cy)) {
                        if (node.data.keptCount > 1) {
                            console.error(`corrPlot (${thisPlot.col}, ${thisPlot.row}), cy is NaN (data '${node.data.label}' has ${node.data.keptCount} kept values)`);
                        }
                        return 0;
                    }
                    return cy;
                })
                .attr("r", node => { 
                    // @ts-ignore - r property added by 'd3.pack'
                    const r = isNaN(node.data.value) ? node.r : node.r * Math.abs(node.data.value);
                    if (isNaN(r)) {
                        if (node.data.keptCount > 1) {
                            console.error(`corrPlot (${thisPlot.col}, ${thisPlot.row}), r is NaN (data '${node.data.label}' has ${node.data.keptCount} kept values)`);
                        }
                        return 0;
                    }
                    return r;
                })
                .attr("stroke", "none")
                .filter(node => node.data.clazz !== "Root")
                .attr("fill", function (node) {
                    if (node.data.clazz === "All") {
                        return thisPlot.style.plotProperties.noCatColor;
                    }
                    return thisPlot.catColorScale(node.data.catIndex);
                });

            // Draw circles which represent a value of 1 for correlation values
            areaSelection
                .selectAll<SVGCircleElement, d3.HierarchyNode<CorrValues>>("circle.cvBorder")
                .data(rootNode.descendants())
                .enter()
                .filter(node => node.data.clazz !== "Root")
                .append("circle")
                .attr("class", node => "cvBorder " + node.data.clazz)
                .attr("cx", node => {
                    // @ts-ignore - x property added by 'd3.pack'
                    const cx = node.x;
                    if (isNaN(cx)) {
                        if (node.data.keptCount > 1) {
                            console.error(`corrPlot (${thisPlot.col}, ${thisPlot.row}), cx is NaN (data '${node.data.label}' has ${node.data.keptCount} kept values)`);
                        }
                        return 0;
                    }
                    return cx;
                })
                .attr("cy", node => {
                    // @ts-ignore - x property added by 'd3.pack'
                    const cy = node.y;
                    if (isNaN(cy)) {
                        if (node.data.keptCount > 1) {
                            console.error(`corrPlot (${thisPlot.col}, ${thisPlot.row}), cy is NaN (data '${node.data.label}' has ${node.data.keptCount} kept values)`);
                        }
                        return 0;
                    }
                    return cy;
                })
                .attr("r", node => { 
                    // @ts-ignore - r property added by 'd3.pack'
                    const r = node.r;
                    if (isNaN(r)) {
                        if (node.data.keptCount > 1) {
                            console.error(`corrPlot (${thisPlot.col}, ${thisPlot.row}), r is NaN (data '${node.data.label}' has ${node.data.keptCount} kept values)`);
                        }
                        return 0;
                    }
                    return r;
                })
                .attr("fill", "none")
                .attr("stroke", categoriesCount ? "black" : "none")
                .on("mouseover", function(node: d3.HierarchyNode<CorrValues>) {
                    thisPlot.mouseoverCircle(node);
                })
                .on("mouseout", function() {
                    thisPlot.mouseout();
                });
        }

        // eslint-disable-next-line max-lines-per-function
        private drawCorrValues(
            _updateType: UpdateType,
            areaSelection: d3.Selection<SVGGElement, CorrPlot, d3.BaseType, unknown>
        ) {
            const thisPlot = this;

            const corrValues = this.corrValues().children;
            const categoriesCount = (this.zColumn !== null && this.zColumn.categories) ? this.zColumn.categories.length : 0;
            const contColorScale = d3.scaleSequential(SpConst.CONTINUOUS_CS[this.corrCsId])
                .domain(thisPlot.repType === CorrPlot.TEXT_REP ? [-1, 1] : [0, 1]);

            const corrGroup = areaSelection.selectAll<SVGGElement, CorrValues>("g.corrGroup").data(corrValues).enter()
                .append("g")
                .attr("class", "corrGroup")
                .on("mouseover", function(cv: CorrValues) {
                    thisPlot.mouseoverText(cv);
                })
                .on("mouseout", function() {
                    thisPlot.mouseout();
                });
            const valueText = corrGroup.append("text")
                .attr("class", "corrNumber")
                .style("fill", function(cv: CorrValues) {
                    if (categoriesCount) {
                        return cv.clazz === "All"
                        ? thisPlot.style.plotProperties.noCatColor
                        : thisPlot.catColorScale(cv.catIndex)
                    }
                    else {
                        const color = contColorScale(
                            thisPlot.repType === CorrPlot.ABS_TEXT_REP
                                ? Math.abs(cv.value)
                                : cv.value
                        );
                        return color ?? SpConst.CONTINUOUS_CS[thisPlot.corrCsId](0);
                    }
                });
                
            if (categoriesCount) {
                const bandScale = d3.scaleBand<number>()
                    .domain(d3.range(categoriesCount + 1))
                    .range([0, this.height - CorrPlot.padding.t])
                    .paddingInner(0.3)
                    .paddingOuter(1);

                corrGroup.append("rect")
                    .attr("class", "corrCat")
                    .attr("x", bandScale.bandwidth() / 2)
                    .attr("y", (_cv: CorrValues, i: number) => (bandScale(i) ?? 0))
                    .attr("width", bandScale.bandwidth())
                    .attr("height", bandScale.bandwidth())
                    .style("fill", cv => cv.clazz === "All"
                        ? "none"
                        : thisPlot.catColorScale(cv.catIndex)
                    );
                    
                valueText
                    .attr("x", bandScale.bandwidth() * 2)
                    .attr("y", (_cv: CorrValues, i: number) => bandScale(i) ?? 0)
                    .attr("dy", bandScale.bandwidth() * 0.6)
                    .attr("font-size", bandScale.bandwidth())
                    .attr("dominant-baseline", "middle")
                    .text(cv => `${ExpFormat.format(cv.value)}`);
            }
            else {
                valueText
                    .attr("x", (this.width - CorrPlot.padding.r) / 2)
                    .attr("y", (this.height - CorrPlot.padding.t) / 2)
                    .attr("font-size", (this.height - CorrPlot.padding.t) / 5 + "px")
                    .attr("text-anchor", "middle")
                    .attr("dominant-baseline", "middle")
                    .text(cv => `${ExpFormat.format(cv.value)}`);
            }
        }

        private mouseoverText(
            corrValues: CorrValues
        ) {
            this.spData.dispatch.call(SpData.HL_GRAPH_EVENT, undefined, this);
            const tooltipLocation = this.tooltipLocation();

            d3.select(this.bindto + " .mspTooltip").remove();
            const mspDiv = d3.select(this.bindto + " .mspDiv")
            const tooltip = mspDiv.append("div")
                .attr("class", "mspTooltip")
                .style("display", "block")
                .style("left", tooltipLocation[0] + "px")
                .style("top", tooltipLocation[1] + "px");

            tooltip.append("div")
                .attr("class", "title")
                .html("Correlation Values");

            switch (corrValues.clazz) {
                case "All": 
                    this.updateTooltipWithAllCorrelation(corrValues);
                    break;
            
                case "Cat": 
                    this.updateTooltipWithCatCorrelation(corrValues);
                    break;
            
                default:
                    break;
            }

            this.updateXYTooltip();
        }

        private tooltipLocation() {
            const mspDivNode = d3.select<HTMLElement, unknown>(this.bindto + " .mspDiv").node();
            const parentBounds = (mspDivNode === null) ? null : mspDivNode.getBoundingClientRect();
            const xParent = (parentBounds === null) ? 0 : parentBounds.x;

            const plotGroup = d3.select<HTMLElement, unknown>(this.bindto + " .mspGroup").node();
            const elementBounds = (plotGroup === null) ? null : plotGroup.getBoundingClientRect();
            const xRect = (elementBounds === null) ? 0 : elementBounds.x;
            const wRect = (elementBounds === null) ? 0 : elementBounds.width;

            return [xRect - xParent + wRect + 5, this.yPlot] as [number, number];
        }

        private drawNA(
            _updateType: UpdateType,
            areaSelection: d3.Selection<SVGGElement, CorrPlot, d3.BaseType, unknown>
        ) {
            const corrText = "NA";

            areaSelection.append("text")
                .attr("class", "naCorrNumber")
                .attr("x", (this.width - CorrPlot.padding.r) / 2)
                .attr("y", (this.height - CorrPlot.padding.t) / 2)
                .attr("font-size", (this.height - CorrPlot.padding.t) / 5 + "px")
                .attr("text-anchor", "middle")
                .attr("dominant-baseline", "middle")
                .text(corrText);
        }

        // eslint-disable-next-line max-lines-per-function
        private corrValues() {
            const corrValues: CorrValues = {
                label: "Root",
                catIndex: NaN,
                clazz: "Root",
                children: [],
                value: NaN,
                pointsCount: NaN,
                keptCount: NaN
            };

            // About Pearson correlation for all points
            const corr = CorrPlot.getPearsonCorrelation(
                this.spData.cutData().map(row => row[this.xColumn.dim]),
                this.spData.cutData().map(row => row[this.yColumn.dim])
            );
            corrValues.children.push({
                label: "All",
                catIndex: NaN,
                clazz: "All",
                children: [],
                value: corr,
                pointsCount: this.spData.sampleData.length,
                keptCount: this.spData.cutData().length
            });

            // About Pearson correlation for each category of points
            let corrCount = 1;
            let corrCumul = Math.abs(corr);
            const zColumn = this.zColumn;
            if (zColumn !== null && zColumn.categories) {
                const categories = zColumn.categories;
                categories.forEach((cat, i) => {
                    const filteredData = this.spData.cutData().filter(row => {
                        const catIndex = row[zColumn.dim];
                        return categories[catIndex] === cat;
                    });
                    const catCorr = CorrPlot.getPearsonCorrelation(
                        filteredData.map(row => row[this.xColumn.dim]),
                        filteredData.map(row => row[this.yColumn.dim])
                    );
                    if (!isNaN(catCorr)) {
                        const catData = this.spData.sampleData.filter(row => {
                            const catIndex = row[zColumn.dim];
                            return categories[catIndex] === cat;
                        });
                        corrValues.children.push({
                            label: (i + 1).toString(),
                            catIndex: i,
                            clazz: "Cat",
                            children: [],
                            value: catCorr,
                            pointsCount: catData.length,
                            keptCount: filteredData.length
                        });
                        corrCount = corrCount + 1;
                        corrCumul = corrCumul + Math.abs(catCorr);
                    }
                });
            }
            return corrValues;
        }

        // eslint-disable-next-line max-lines-per-function
        private mouseoverCircle(
            node: d3.HierarchyNode<CorrValues>
        ) {
            this.spData.dispatch.call(SpData.HL_GRAPH_EVENT, undefined, this);
            const tooltipLocation = this.tooltipLocation();

            d3.select(this.bindto + " .mspTooltip").remove();
            const mspDiv = d3.select(this.bindto + " .mspDiv")
            const tooltip = mspDiv.append("div")
                .attr("class", "mspTooltip")
                .style("display", "block")
                .style("left", tooltipLocation[0] + "px")
                .style("top", tooltipLocation[1] + "px");

            tooltip.append("div")
                .attr("class", "title")
                .html("Correlation Circular Treemap");

            if (typeof node.data === "undefined") {
                return;
            }

            switch (node.data.clazz) {
                case "All": 
                    this.updateTooltipWithAllCorrelation(node.data);
                    break;
            
                case "Cat": 
                    this.updateTooltipWithCatCorrelation(node.data);
                    break;
            
                default:
                    break;
            }

            this.updateXYTooltip();
        }

        private updateXYTooltip() {
            const subTipDiv = d3.select(this.bindto + " .mspTooltip").append("div")
                .attr("class", "subTipDiv");

            subTipDiv.append("div")
                .html(`x: ${this.xColumn.label.replace(/<br>/gi, " ")}`);
            subTipDiv.append("div")
                .html(`y: ${this.yColumn.label.replace(/<br>/gi, " ")}`);
        }

        private updateTooltipWithAllCorrelation(corrValues: CorrValues) {
            const subTipDiv = d3.select(this.bindto + " .mspTooltip").append("div")
                .attr("class", "subTipDiv");

            subTipDiv.append("div")
                .html(`<span class='swatch' style='background:"none"'>&nbsp;</span> <span class='strongValue'>${ExpFormat.format(corrValues.value)}</span>`);

            const zColumn = this.zColumn;
            if (zColumn !== null && zColumn.categories) {
                subTipDiv.append("div")
                    .html(`Correlation, whatever the value of ${zColumn.label.replace(/<br>/gi, " ")}`);
            }

            subTipDiv.append("div")
                .html(`${corrValues.keptCount} sample points (${corrValues.pointsCount - corrValues.keptCount} filtered points)`);
        }

        private updateTooltipWithCatCorrelation(corrValues: CorrValues) {
            const zColumn = this.zColumn;
            if (!zColumn || !zColumn.categories) {
                console.error("'mouseoverCircleCat' called, but Z column is not categorial");
                return;
            }
            const thisPlot = this;

            const subTipDiv = d3.select(this.bindto + " .mspTooltip").append("div")
                .attr("class", "subTipDiv");

            const category = zColumn.categories[corrValues.catIndex];
            const color = thisPlot.catColorScale(corrValues.catIndex);

            subTipDiv.append("div")
                .html(`<span class='swatch' style='background:${color}'>&nbsp;</span> <span class='strongValue'>${ExpFormat.format(corrValues.value)}</span>`);
                
            subTipDiv.append("div")
                .html(`Correlation when ${zColumn.label.replace(/<br>/gi, " ")} = ${category}`);
                
            subTipDiv.append("div")
                .html(`${corrValues.keptCount} sample points (${corrValues.pointsCount - corrValues.keptCount} filtered points)`);
        }

        private mouseout() {
            d3.select(this.bindto + " .mspTooltip").style("display", "none");
        }

        private updateZScale() {
            const zColumn = this.zColumn;
            if (zColumn !== null && zColumn.categories !== null) {
                const zMax = zColumn.domain()[1];
                this.catColorScale = SpConst.CATEGORIAL_CS[this.categoricalCsId]
                    .domain(d3.range(zMax));
            }
        }

        private static getPearsonCorrelation(x: number[], y: number[]) {
                // Source: https://memory.psych.mun.ca/tech/js/correlation.shtml
                let shortestArrayLength = 0;
        
                if (x.length === y.length) {
                        shortestArrayLength = x.length;
                } else if (x.length > y.length) {
                        shortestArrayLength = y.length;
                        console.error("x has more items in it, the last " + (x.length - shortestArrayLength) + " item(s) will be ignored");
                } else {
                        shortestArrayLength = x.length;
                        console.error("y has more items in it, the last " + (y.length - shortestArrayLength) + " item(s) will be ignored");
                }
        
                let sum_x = 0;
                let sum_y = 0;
                let sum_xy = 0;
                let sum_x2 = 0;
                let sum_y2 = 0;
        
                for (let i = 0; i < shortestArrayLength; i++) {
                        sum_x += x[i];
                        sum_y += y[i];
                        sum_xy += x[i] * y[i];
                        sum_x2 += x[i] * x[i];
                        sum_y2 += y[i] * y[i];
                }
        
                const step1 = (shortestArrayLength * sum_xy) - (sum_x * sum_y);
                const step2 = (shortestArrayLength * sum_x2) - (sum_x * sum_x);
                const step3 = (shortestArrayLength * sum_y2) - (sum_y * sum_y);
                const step4 = Math.sqrt(step2 * step3);
                const answer = step1 / step4;
        
                return answer;
        }
    }

    type CorrValues = {
        label: string;
        catIndex: number;
        clazz: string;
        children: CorrValues[];
        value: number;
        pointsCount: number;
        keptCount: number;
    }
}
