// eslint-disable-next-line no-unused-vars
namespace spm {
    export class RowFilter {
        column: Column;

        // Set when a brush is modified
        // Read when multibrush is initialized
        contCutoffs: ContCutoff[] | null = null;

        keptCatIndexes: Set<number> | null = null;

        constructor(column: Column) {
            this.column = column;
        }

        // To call when a category is clicked.
        toggleCategory(catIndex: number) {
            if (this.column.categories) {
                if (this.keptCatIndexes === null) {
                    this.keptCatIndexes = new Set(d3.range(this.column.categories.length));
                    this.keptCatIndexes.delete(catIndex);
                }
                else if (this.keptCatIndexes.has(catIndex)) {
                    this.keptCatIndexes.delete(catIndex);
                }
                else {
                    this.keptCatIndexes.add(catIndex);
                    if (this.keptCatIndexes.size === this.column.categories.length) {
                        this.keptCatIndexes = null;
                    }
                }
            }
            else {
                console.error("categories is null but 'toggleCategory' is called.");
            }
        }

        // To call when the overlay of categories is clicked.
        toggleCategories() {
            if (this.column.categories === null) {
                console.error("categories is null but 'toggleCategories' is called.");
            }
            else {
                if (this.keptCatIndexes === null) {
                    this.keptCatIndexes = new Set();
                }
                else {
                    this.keptCatIndexes = null;
                }
            }
        }

        // To call to respond to a request (API used by R htmlwidget)
        getCutoffs(): ContCutoff[] | CatCutoff[] | null {
            const categories = this.column.categories;
            if (categories) {
                if (this.keptCatIndexes === null) {
                    return null;
                }
                return [...this.keptCatIndexes].map(catIndex => categories[catIndex]);
            }
            return this.contCutoffs;
        }

        // To call to respond to a request (API used by R htmlwidget)
        setCutoffs(cutoffs: ContCutoff[] | CatCutoff[] | null | undefined) {
            if (cutoffs) {
                const categories = this.column.categories;
                if (categories) {
                    if (cutoffs.length !== 0 && typeof cutoffs[0] !== "string" && typeof cutoffs[0] !== "number") {
                        console.log("Wrong categorical cutoffs are provided:", cutoffs);
                    }
                    else {
                        const catCutoffs = cutoffs as CatCutoff[];
                        const indexes = catCutoffs
                            .map(catCo => {
                                const catIndex = categories.indexOf(catCo.toString());
                                if (catIndex === -1) {
                                    console.log(catCo + " is not a category of " + this.column.dim);
                                }
                                return catIndex;
                            })
                            .filter(index => index !== -1);
                        this.keptCatIndexes = new Set(indexes);
                    }
                }
                else {
                    if (typeof cutoffs[0] === "string" || typeof cutoffs[0] === "number") {
                        console.log("categories is null but categorical cutoffs are provided:", cutoffs);
                    }
                    else {
                        this.contCutoffs = (cutoffs as ContCutoff[]).map(co => {
                            // reverse order
                            return co.sort(function(a, b) {
                                return b - a;
                            });
                        });
                    }
                }
            }
            else {
                this.contCutoffs = null;
                this.keptCatIndexes = null;
            }
        }

        // Not used
        hasFilters() {
            return this.contCutoffs !== null || this.keptCatIndexes !== null;
        }

        // Used to class 'category' dom elements (active/inactive)
        // Used to update 'cutRows' attribute
        isKeptRow(row: Row) {
            return this.isKeptValue(row[this.column.dim]);
        }

        isKeptValue(value: number) {
            if (this.contCutoffs !== null) {
                let active: boolean = false;

                this.contCutoffs.forEach(function(contCutoff: ContCutoff) {
                    active =
                        active ||
                        (contCutoff[0] <= value && value <= contCutoff[1]);
                });
                return active;
            }
            if (this.keptCatIndexes !== null) {
                return this.keptCatIndexes.has(value);
            }
            return true;
        }
    }
}