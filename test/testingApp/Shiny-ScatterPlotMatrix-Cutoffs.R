library(shiny)
library(scatterPlotMatrix)

ui <- fluidPage(
  # Populate with some widgets
  titlePanel("ScatterPlotMatrix"),
  wellPanel(
    fluidRow(
      column(
        1,
        h4("Col2")
      ),
      column(
        1,
        checkboxInput("Col2Cat1_1", "Cat1-1", TRUE)
      ),
      column(
        1,
        checkboxInput("Col2Cat1_2", "Cat1-2", TRUE)
      ),
      column(
        1,
        h4("Col4")
      ),
      column(
        1,
        checkboxInput("Col4Cat2_1", "Cat2-1", TRUE)
      ),
      column(
        1,
        checkboxInput("Col4Cat2_2", "Cat2-2", TRUE)
      ),
      column(
        1,
        checkboxInput("Col4Cat2_3", "Cat2-3", TRUE)
      ),
      column(
        1,
        checkboxInput("Col4Cat2_4", "Cat2-4", TRUE)
      )
    )
  ),
  fluidRow(
    column(
      12,
      scatterPlotMatrixOutput("spMatrix", height = 960), 
      align="center"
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
        return(10^(i %% 24) * rnorm(sampleSize, 35, 5))
      }
      return(10^-(i %% 24) * runif(sampleSize, -i, i))
    })

    toreturn <- {}
    toreturn$data <- data.frame(mat)
    names(toreturn$data) <- columnNames
    toreturn$categorical <- categorical
    toreturn
  })

  cutoffs <- reactive({
    args <- fakeData()
    allCat <- combinationsCategories()
    toKeep <- sapply(allCat, function(cat) {
      splittedCat <- unlist(strsplit(cat, "[|]"))
      col2Filter <- (input$Col2Cat1_1 && "Cat1-1" == splittedCat[1] || input$Col2Cat1_2 && "Cat1-2" == splittedCat[1])
      col4Filter <- (input$Col4Cat2_1 && "Cat2-1" == splittedCat[2] || input$Col4Cat2_2 && "Cat2-2" == splittedCat[2] || input$Col4Cat2_3 && "Cat2-3" == splittedCat[2] || input$Col4Cat2_4 && "Cat2-4" == splittedCat[2])
      return (col2Filter && col4Filter)
    })
    toKeepIndexes <- Filter(function(i) toKeep[[i]], 1:length(allCat))
    xyCutoffs <- sapply(toKeepIndexes, function(i) {
      list(list(NULL, c(i - 1 - 1/8, i - 1 + 1/8)))
    })
    list(list(xDim="Col2", yDim="allCategorical", xyCutoffs = xyCutoffs))
  })

  combinationsCategories <- reactive({
    c("Cat1-1|Cat2-1", "Cat1-1|Cat2-2", "Cat1-1|Cat2-3", "Cat1-1|Cat2-4", "Cat1-2|Cat2-1", "Cat1-2|Cat2-2", "Cat1-2|Cat2-3", "Cat1-2|Cat2-4")
  })

  output$spMatrix <- renderScatterPlotMatrix({
    args <- fakeData()

    # Add a categorical column containing concatanation of all categorical columns
    args$data$allCategorical = paste(args$data$Col1, args$data$Col3, sep = "|")

    # Add catagories definition of the new column 'allCategorical'
    newCategorical <- c(args$categorical, list(combinationsCategories()))

    scatterPlotMatrix(
      data = args$data,
      categorical = newCategorical,
      cutoffs = isolate(cutoffs()),
      zAxisDim = "allCategorical",
      distribType = 1,
      keptColumns = c(FALSE, TRUE, FALSE, TRUE, FALSE),
      corrPlotType = "Text",
      controlWidgets = TRUE
    )
  })
  
  observe({
    scatterPlotMatrix::setZAxis("spMatrix", "allCategorical")
    scatterPlotMatrix::setCutoffs("spMatrix", cutoffs())
  })
}
shinyApp(ui, server)