import * as d3 from "d3";
import { SpData } from "./spData";
import { Row } from "./spConst";
import { ExpFormat } from "./expFormat";

    export class Column {
        static readonly INPUT: string = "Input";

        static readonly OUTPUT: string = "Output";

        dimIndex: number;

        dim: string;

        label: string;

        categories: (number | string)[] | null | undefined;

        myDomain: [number, number] | [undefined, undefined];

        sd: number;

        p25: number;
        
        p75: number;

        ioType: string;

        constructor(
            dim: string,
            dimIndex: number,
            spData: SpData,
            label: string,
            categories: (number | string)[] | null | undefined,
            ioType: string
        ) {
            this.dimIndex = dimIndex;
            this.dim = dim;
            this.label = label;
            this.categories = categories;
            this.myDomain = d3.extent(spData.sampleData, function (row) { return +row[dim]; });
            this.ioType = ioType;
            
            const data = spData.sampleData.map(function(row) { return row[dim]; });
            this.sd = d3.deviation(data) as number;

            const sorteddata = data.filter(d => d !== null && !isNaN(d)).sort(d3.ascending)
            this.p25 = d3.quantile(sorteddata, 0.25) as number;
            this.p75 = d3.quantile(sorteddata, 0.75) as number;
        }

        domain() {
            if (typeof this.myDomain[0] === "undefined" || typeof this.myDomain[1] === "undefined") {
                console.error("Wrong domain for ", this.dim);
                return [0, 1];
            }
            if (this.categories === null) {
                return this.myDomain as [number, number];
            }
            else {
                return [this.myDomain[0] - 0.4, this.myDomain[1] + 0.6];
            }
        }
        
        formatedRowValue(row: Row) {
            return this.formatedValue(row[this.dim]);
        }

        formatedValue(value: number) {
            if (this.categories) {
                if (value >= 0 && value < this.categories.length) {
                    return Number.isInteger(value.valueOf()) ? this.categories[value.valueOf()].toString() : "";
                }
                console.warn(value, " is not valid, it should be between 0 and ", this.categories.length);
                return "";
            }
            else {
                return ExpFormat.format(value);
            }
        }

        axisTicks() {
            if (this.categories) {
                return this.categories.length;
            }
            else {
                return 4;
            }
        }

        labelText() {
            return this.label.replace(/<br>/gi, " ");
        }

        isInput(): boolean {
            return this.ioType === Column.INPUT;
        }
        isOutput(): boolean {
            return this.ioType === Column.OUTPUT;
        }

    }