# Features

## Mouse interactions

- Hovering over a point (when `mouseMode` is `tooltip`) => Highlight and display information

![`hovering`](./snapshots/scatterPlotMatrix/hovering.gif)

- single click on a column header => Assign a color to each point depending on its position on the column

![`coloring`](./snapshots/scatterPlotMatrix/coloring.gif)

- drag and drop inside a scatterplot (when `mouseMode` is `filter`) => Define an area outside of which points must be filtered
- single click outside this area => Remove all filtering areas

![`filtering-values`](./snapshots/scatterPlotMatrix/filtering-values.gif)

- vertical drag and drop the column slider => Set position of the slider, specifying which columns interval is visible

![`slider`](./snapshots/scatterPlotMatrix/slider.gif)

## Basic usage (dataset uses `factor` type)

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris)
# 'Species' column is of factor type and has box representation for its categories
```

![basic usage (with factor)](./snapshots/scatterPlotMatrix/basic-with-factor.png)

## `slidersPosition` argument

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, slidersPosition = list(
  dimCount = 3, # Number of columns to draw
  xStartingDimIndex = 2, # Index of first drawn column horizontally
  yStartingDimIndex = 2 # Index of first drawn column vertically
))
# Set initial position of sliders, specifying which columns intervals are visible.
# Here, visible columns starts at second column in x direction, second column in y direction, and three columns are represented.
```

![`slidersPosition`](./snapshots/scatterPlotMatrix/slidersPosition.png)

## `zAxisDim` argument (referenced column is categorical)

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, zAxisDim = "Species")
# Each point has a color depending of its 'Species' value
```

![`zAxisDim` with categorical column](./snapshots/scatterPlotMatrix/zAxisDim-Cat.png)

## `categoricalCS` argument

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, zAxisDim = "Species", categoricalCS = "Set1")
# Colors used for categories are not the same as previously (supported values: Category10, Accent, Dark2, Paired, Set1)
```

![`categoricalCS`](./snapshots/scatterPlotMatrix/categoricalCS.png)

## `zAxisDim` argument (referenced column is continuous)

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, zAxisDim = "Sepal.Length")
# Each point has a color depending of its 'Sepal.Length' value
```

![`zAxisDim` with continuous column](./snapshots/scatterPlotMatrix/zAxisDim-Cont.png)

## `continuousCS` argument

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, zAxisDim = "Sepal.Length", continuousCS = "YlOrRd")
# Colors used for points are not the same as previously (supported values: "Viridis", "Inferno", "Magma", "Plasma", "Warm", "Cool", "Rainbow", "CubehelixDefault", "Blues","Greens", "Greys", "Oranges", "Purples", "Reds", "BuGn", "BuPu", "GnBu", "OrRd", "PuBuGn","PuBu", "PuRd", "RdBu", "RdPu", "YlGnBu", "YlGn", "YlOrBr", "YlOrRd")
```

![`continuousCS`](./snapshots/scatterPlotMatrix/continuousCS.png)

## `corrPlotType` argument

Supported values: Empty, Circles, Text, AbsText

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, corrPlotType = "Text")
# Correlation plots use simple texts instead of circle tree maps as previously;
# Value of correlations is used to attribute the color, using a color scale with a domain [-1; 1] and the palette 'RdBu'
```

![`corrPlotType-text`](./snapshots/scatterPlotMatrix/corrPlotType-text.png)

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, corrPlotType = "AbsText")
# Absolute value of correlations is used to attribute the color, using a color scale with a domain [0; 1] and palette 'Blues'
```

![`corrPlotType-absText`](./snapshots/scatterPlotMatrix/corrPlotType-absText.png)

## Basic usage (dataset doesn't use `factor` type)

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(mtcars)
# Several columns are of numerical type but should be of factor type (for example 'cyl')
```

![basic usage (without factor)](./snapshots/scatterPlotMatrix/basic-without-factor.png)

## `categorical` argument

``` R
library(scatterPlotMatrix)
categorical <- list(NULL, c(4, 6, 8), NULL, NULL, NULL, NULL, NULL, c(0, 1), c(0, 1), 3:5, 1:8)
scatterPlotMatrix(mtcars, categorical = categorical, zAxisDim = "cyl")
# 'cyl' and four last columns have a box representation for its categories (use top slider to see the last three columns)
```

![`categorical`](./snapshots/scatterPlotMatrix/categorical.png)

## `distribType` argument

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, zAxisDim = "Species", distribType = 1)
# Distribution plots are of type 'density plot' (instead of histogram)
```

![`distribType`](./snapshots/scatterPlotMatrix/distribType.png)

## `regressionType` argument

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, zAxisDim = "Species", regressionType = 1)
# Add linear regression plots
```

![`regressionType`](./snapshots/scatterPlotMatrix/regressionType.png)

## `cutoffs` argument

``` R
library(scatterPlotMatrix)
cutoffs <- list(
  list(
    xDim = "Sepal.Length",
    yDim = "Species",
    xyCutoffs = list(
      list(c(4, 8), c(-0.1, 0.1)),
      list(c(4, 8), c(1.9, 2.1))
    )
  )
)
scatterPlotMatrix(iris, zAxisDim = "Species", cutoffs = cutoffs)
```

Traces which are not kept by cutoffs are greyed; only kept traces are used for histograms.

![`cutoffs`](./snapshots/scatterPlotMatrix/cutoffs.png)

## `rotateTitle` argument

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, zAxisDim = "Species", rotateTitle = TRUE)
# Column names are rotated (can be useful for long column names)
```

![`rotateTitle`](./snapshots/scatterPlotMatrix/rotateTitle.png)

## `columnLabels` argument

``` R
library(scatterPlotMatrix)
columnLabels <- gsub("\\.", "<br>", colnames(iris))
scatterPlotMatrix(iris, zAxisDim = "Species", columnLabels = columnLabels)
# Given names are displayed in place of column names found in dataset; <br> is used to insert line breaks
```

![`columnLabels`](./snapshots/scatterPlotMatrix/columnLabels.png)

## `cssRules` argument

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, cssRules = list(
    ".jitterZone" = "fill: pink", # Set background of plot to pink
    ".tick text" = c("fill: red", "font-size: 1.8em") # Set text of axes ticks red and greater
))
# Apply CSS to the plot. CSS is a simple way to describe how elements on a web page should be displayed (position, colour, size, etc.). 
```

You can learn the basics at [W3Schools](https://www.w3schools.com/css/).
You can learn how to examine and edit css at [MDN Web Docs](https://developer.mozilla.org/en-US/docs/Tools/Page_Inspector/How_to/Open_the_Inspector) for Firexox or [Chrome devtools](https://developer.chrome.com/docs/devtools/css/) for Chrome.

![`cssRules`](./snapshots/scatterPlotMatrix/cssRules.png)

## `plotProperties` argument

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, plotProperties = list(
  noCatColor = "DarkCyan", # Color used when categories coloring is not active
  point = list(
    alpha = 0.3, # Opacity value used for points
    radius = 4 # Radius used to draw points as circles
  )
))
# Adjust some properties which can not be set through CSS (mainly size, color and opacity of points).
# Here, points of plot are customised: two times greater, with opacity reduced from 0.5 to 0.3, and a 'DarkCyan' color
```

![`plotProperties`](./snapshots/scatterPlotMatrix/plotProperties.png)

