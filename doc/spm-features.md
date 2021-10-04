# Features

## Basic usage (dataset uses `factor` type)

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris)
# 'Species' column is of factor type and has box representation for its categories
```

![basic usage (with factor)](./snapshots/scatterPlotMatrix/basic-with-factor.png)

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

``` R
library(scatterPlotMatrix)
scatterPlotMatrix(iris, zAxisDim = "Species", corrPlotType = "Text", corrPlotCS = "YlGnBu")
# Correlation plots uses simple texts instead of circle tree maps as previously (supported values: Circles, Text)
```

![`corrPlotType`](./snapshots/scatterPlotMatrix/corrPlotType-text.png)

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

