import * as d3 from "d3";

export type PointPlotProperties = {
    radius: number;
    alpha: number;
};

export type RegressionPlotProperties = {
    strokeWidth: number;
};

export type PlotProperties = {
    noCatColor: string;
    watermarkColor: string;
    point: PointPlotProperties;
    regression: RegressionPlotProperties;
};
    export class Style {

        bindto: string;
        
        cssRules: Record<string, string | string[]> | null | undefined;

        plotProperties: PlotProperties;

        static defaultPlotProperties() {
            return {
                /** Color used when categories coloring is not applied */
                noCatColor: "#43665e",
    
                /** Color used to show in background full plots, with cutoffs */
                watermarkColor: "#e4e4e4",
    
                point: {
                    /** Radius used to draw points as circles */
                    radius: 2,
    
                    /** Opacity value used for points */
                    alpha: 0.5
                },
                regression: {
                    /** Width of path stroke */
                    strokeWidth: 4
                }
            }
        }

        constructor(bindto: string) {
            this.bindto = bindto;
            this.plotProperties = Style.defaultPlotProperties();
        }

        public initWith(
            cssRules: Record<string, string | string[]> | null | undefined,
            plotProperties: PlotProperties
        ) {
            this.cssRules = cssRules;
            this.plotProperties = Style.defaultPlotProperties();

            if (plotProperties) {
                if (typeof plotProperties.noCatColor !== "undefined") {
                    if (Style.isValidColor(plotProperties.noCatColor)) {
                        this.plotProperties.noCatColor = plotProperties.noCatColor;
                    }
                    else {
                        console.error(`plotProperties.noCatColor ${plotProperties.noCatColor} is invalid`);
                    }
                }

                if (typeof plotProperties.watermarkColor !== "undefined") {
                    if (Style.isValidColor(plotProperties.watermarkColor)) {
                        this.plotProperties.watermarkColor = plotProperties.watermarkColor;
                    }
                    else {
                        console.error(`plotProperties.watermarkColor ${plotProperties.watermarkColor} is invalid`);
                    }
                }
            }

            if (plotProperties && plotProperties.point) {
                this.initPointPlotPropertiesWith(plotProperties.point);
            }

            if (plotProperties && plotProperties.regression) {
                this.initRegressionPlotPropertiesWith(plotProperties.regression);
            }
        }

        private initPointPlotPropertiesWith(pointPlotProperties: PointPlotProperties) {
            if (typeof pointPlotProperties.alpha !== "undefined") {
                if (Style.isValidAlpha(pointPlotProperties.alpha)) {
                    this.plotProperties.point.alpha = +pointPlotProperties.alpha;
                }
                else {
                    console.error(`plotProperties.alpha ${pointPlotProperties.alpha} is invalid`);
                }
            }

            if (typeof pointPlotProperties.radius !== "undefined") {
                if (Style.isPositiveNumber(pointPlotProperties.radius)) {
                    this.plotProperties.point.radius = +pointPlotProperties.radius;
                }
                else {
                    console.error(`plotProperties.point.radius ${pointPlotProperties.radius} is invalid`);
                }
            }
        }

        private initRegressionPlotPropertiesWith(regressionPlotProperties: RegressionPlotProperties) {
            if (typeof regressionPlotProperties.strokeWidth !== "undefined") {
                if (Style.isPositiveNumber(regressionPlotProperties.strokeWidth)) {
                    this.plotProperties.regression.strokeWidth = +regressionPlotProperties.strokeWidth;
                }
                else {
                    console.error(`plotProperties.regression.strokeWidth ${regressionPlotProperties.strokeWidth} is invalid`);
                }
            }
        }

        static isValidColor(colorSpecifier: string) {
            return colorSpecifier !== null && d3.color(colorSpecifier) !== null;
        }

        static isValidAlpha(value: number | string) {
            if (value) {
                const valueAsNumber = +value;
                return valueAsNumber >= 0 && valueAsNumber <= 1 && valueAsNumber.toString(10) === value.toString(10);

            }
            return false;
        }

        static isPositiveNumber(value: number | string) {
            if (value) {
                const valueAsNumber = +value;
                return valueAsNumber >= 0 && valueAsNumber.toString(10) === value.toString(10);

            }
            return false;
        }

        public applyCssRules() {
            if (this.cssRules) {
                for (const [selector, declarations] of Object.entries(this.cssRules)) {
                    const selection = d3.select(this.bindto).selectAll(selector);
    
                    const applyDeclaration = (declaration: string) => {
                        const splitted = declaration.split(":");
                        if (splitted.length === 2) {
                            selection.style(splitted[0], splitted[1]);
                        }
                        else {
                            console.error("Invalid CSS declaration:", declaration);
                        }
                    }
                    if (Array.isArray(declarations)) {
                        declarations.forEach(applyDeclaration);
                    }
                    if (typeof declarations === "string") {
                        applyDeclaration(declarations);
                    }
                }
            }
        }
    }