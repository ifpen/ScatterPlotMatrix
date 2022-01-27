// eslint-disable-next-line no-unused-vars
namespace spm {
    export class Style {

        bindto: string;
        
        cssRules: Record<string, string | string[]> | null | undefined;

        plotProperties: PlotProperties = {
            /** Color used when categories coloring is not active */
            noCatColor: "#43665e",

            /** Color used when categories coloring is active */
            allCatColor: "#555",

            /** Opacity value used for points et regressions representation */
            globalAlpha: 0.5,

            point: {
                /** Radius used to draw points as circles */
                radius: 2,
            },
            regression: {
                /** Width of path stroke */
                strokeWidth: 4
            }
        };

        constructor(bindto: string) {
            this.bindto = bindto;
        }

        public initWith(
            cssRules: Record<string, string | string[]> | null | undefined,
            plotProperties: PlotProperties
        ) {
            this.cssRules = cssRules;

            if (plotProperties) {
                if (typeof plotProperties.globalAlpha !== "undefined") {
                    if (Style.isValidAlpha(plotProperties.globalAlpha)) {
                        this.plotProperties.globalAlpha = +plotProperties.globalAlpha;
                    }
                    else {
                        console.error(`plotProperties.globalAlpha ${plotProperties.globalAlpha} is invalid`);
                    }
                }

                if (typeof plotProperties.noCatColor !== "undefined") {
                    if (Style.isValidColor(plotProperties.noCatColor)) {
                        this.plotProperties.noCatColor = plotProperties.noCatColor;
                    }
                    else {
                        console.error(`plotProperties.noCatColor ${plotProperties.noCatColor} is invalid`);
                    }
                }

                if (typeof plotProperties.allCatColor !== "undefined") {
                    if (Style.isValidColor(plotProperties.allCatColor)) {
                        this.plotProperties.allCatColor = plotProperties.allCatColor;
                    }
                    else {
                        console.error(`plotProperties.allCatColor ${plotProperties.allCatColor} is invalid`);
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

        public initPointPlotPropertiesWith(pointPlotProperties: PointPlotProperties) {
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

    export type PointPlotProperties = {
        radius: number;
    };

    export type RegressionPlotProperties = {
        strokeWidth: number;
    };

    export type PlotProperties = {
        noCatColor: string;
        allCatColor: string;
        globalAlpha: number;
        point: spm.PointPlotProperties;
        regression: spm.RegressionPlotProperties;
    };
}