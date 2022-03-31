library(shiny)
library(scatterPlotMatrix)

ui <- fluidPage(
  # Populate with some widgets
  titlePanel("ScatterPlotMatrix"),
  wellPanel(
    fluidRow(
      column(
        1,
        h4("Col1")
      ),
      column(
        1,
        checkboxInput("Col1Cat1_1", "Cat1-1", TRUE)
      ),
      column(
        1,
        checkboxInput("Col1Cat1_2", "Cat1-2", TRUE)
      ),
      column(
        1,
        h4("Col3")
      ),
      column(
        1,
        checkboxInput("Col3Cat2_1", "Cat2-1", TRUE)
      ),
      column(
        1,
        checkboxInput("Col3Cat2_2", "Cat2-2", TRUE)
      ),
      column(
        1,
        checkboxInput("Col3Cat2_3", "Cat2-3", TRUE)
      ),
      column(
        1,
        checkboxInput("Col3Cat2_4", "Cat2-4", TRUE)
      )
    )
  ),
  fluidRow(
    column(
      12,
      scatterPlotMatrixOutput("spMatrix", height = 960),
      align = "center"
    )
  )
)

server <- function(input, output, session) {

  fakeData <- reactive({
    sampleSize <- 100
    columnCount <- 4
    columnNames <- sapply(1:columnCount, function(i) paste("Col", i, sep = ""))
    categoricalColumnsRatio <- 2
    categorical <- sapply(1:columnCount, function(i) {
      if (i %% categoricalColumnsRatio == 1) {
        catId <- (i + categoricalColumnsRatio - 1) / categoricalColumnsRatio
        prefix <- paste("Cat", catId, "-", sep = "")
        return(paste(prefix, c(1:(catId * 2)), sep = ""))
      }
      return(NULL)
    })
    mat <- sapply(1:columnCount, function(i) {
      if (i %% categoricalColumnsRatio == 1) {
        return(sample(categorical[[i]], size = sampleSize, replace = T))
      }
      if (i %% 2 == 0) {
        return(10^ (i %% 24) * rnorm(sampleSize, 35, 5))
      }
      return(10^- (i %% 24) * runif(sampleSize, -i, i))
    })

    toreturn <- list()
    toreturn$data <- data.frame(mat)
    names(toreturn$data) <- columnNames
    toreturn$categorical <- categorical
    toreturn
  })

  categoricalVariables <- reactive({
    c("Col1", "Col3")
  })

  categoricalSelection <- reactive({
    uiMap <- list()

    uiMap["Col1Cat1_1"] <- "Col1|Cat1-1"
    uiMap["Col1Cat1_2"] <- "Col1|Cat1-2"

    uiMap["Col3Cat2_1"] <- "Col3|Cat2-1"
    uiMap["Col3Cat2_2"] <- "Col3|Cat2-2"
    uiMap["Col3Cat2_3"] <- "Col3|Cat2-3"
    uiMap["Col3Cat2_4"] <- "Col3|Cat2-4"

    uiNamesToKeep <- Filter(function(name) shiny::reactiveValuesToList(input)[name], names(uiMap))
    categoriesToKeep <- sapply(uiNamesToKeep, function(name) {
      uiMap[[name]]
    })
    as.vector(categoriesToKeep)
  })

  cutoffs <- reactive({
    if (length(filteredCategoricalVariables()) == 0) {
      return(NULL)
    }
    groupCategories <- groupColumnCategories()
    toKeepIndexes <- Filter(
      function(i) {
        splittedCat <- unlist(strsplit(groupCategories[[i]], ", "))
        splittedCat <- gsub(".*=", "", splittedCat)
        toSearch <- sapply(seq_len(length(splittedCat)), function(catIndex) {
          paste(filteredCategoricalVariables()[catIndex], splittedCat[catIndex], sep = "|")
        })
        setequal(intersect(categoricalSelection(), toSearch), toSearch)
      },
      seq_len(length(groupCategories))
    )
    xyCutoffs <- sapply(toKeepIndexes, function(i) {
      list(list(NULL, c(i - 1 - 1 / 8, i - 1 + 1 / 8)))
    })
    list(list(xDim = "Col2", yDim = "group", xyCutoffs = xyCutoffs))
  })

  groupColumn <- reactive({
    args <- fakeData()
    filteredCatVarList <- filteredCategoricalVariables()
    df <- args$data[filteredCatVarList]
    sapply(seq_len(nrow(df)),
      function(i) paste(names(df), df[i, ], sep = "=", collapse = ", "))
  })

  filteredCategoricalVariables <- reactive({
    if (length(categoricalSelection()) == 0) {
      return(c())
    }
    Filter(function(name) any(startsWith(categoricalSelection(), name)), categoricalVariables())
  })

  groupColumnCategories <- reactive({
    as.list(levels(as.factor(groupColumn())))
  })

  output$spMatrix <- renderScatterPlotMatrix({
    args <- fakeData()

    # Add a categorical column containing concatanation of all categorical columns
    args$data$group <- groupColumn()

    # Add catagories definition of the new column 'group'
    newCategorical <- c(args$categorical, list(groupColumnCategories()))

    scatterPlotMatrix(
      data = args$data,
      categorical = newCategorical,
      cutoffs = isolate(cutoffs()),
      zAxisDim = if (length(isolate(filteredCategoricalVariables())) != 0) "group" else NULL,
      distribType = 1,
      keptColumns = c(FALSE, TRUE, FALSE, TRUE, FALSE),
      corrPlotType = "Text",
      eventInputId = ".myEvent",
      controlWidgets = TRUE
    )
  })

  observe({
    shiny::req(shiny::isolate(length(filteredCategoricalVariables() != 0)), cutoffs())
    scatterPlotMatrix::setZAxis("spMatrix", "group")
    scatterPlotMatrix::setCutoffs("spMatrix", cutoffs())
  })
}
shinyApp(ui, server)