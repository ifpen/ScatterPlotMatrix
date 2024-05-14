
# multipleScatterPlot

'multipleScatterPlot' is: 
- an interactive panel of up to 9 scatter plots (powered by [d3.js](https://d3js.org/));
- an HTML widget for R that render in various contexts including the R console, 'R Markdown' documents, and 'Shiny' web applications (thanks to the [htmlwidgets](https://www.htmlwidgets.org/) package);
- a Shiny widget that can be updated programmatically and whose some actions can trigger reactions.

## Installation

You can install this package from GitLab:

``` r
if (!require('devtools')) install.packages('devtools')
devtools::install_gitlab(host = 'ifpen-gitlab.appcollaboratif.fr', repo = 'detocs/scatterplotmatrix', subdir = 'htmlwidget/msp')
```

## Example

``` r
library(multipleScatterPlot)
xAxisDim <- rep(colnames(iris), len = 9) # columns to associate to each X axis
yAxisDim <- rep(colnames(iris), each = 2, len = 9) # columns to associate to each Y axis
zAxisDim <- "Species" # a unique column is used to apply same coloring for each scatter plot
multipleScatterPlot(iris, xAxisDim = xAxisDim, yAxisDim = yAxisDim, zAxisDim = zAxisDim)
```

