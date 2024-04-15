library(shiny)
library(shinyjs)
library(shinyBS)
# To unload 'scatterPlotMatrix' (only useful for development),
# use: \code{detach("package:scatterPlotMatrix", unload=TRUE)}
library(scatterPlotMatrix)

# load 'htmlwidgets' (useful for 'Save As Html" action)
library(htmlwidgets)

###############################
#  Define client user interface
###############################

ui <- fluidPage(
  useShinyjs(),  # Set up shinyjs
  tags$head(
    tags$style(HTML("
      em {
        color: #3399ff;
      }"))
  ),
  # Populate with some widgets
  titlePanel("ScatterPlotMatrix"),
  br(),
  bsCollapse(
    bsCollapsePanel(
      "Arguments",
      style = "primary",
      fluidRow(
        column(
          2,
          tags$div(
            em("'data' argument"),
            numericInput("sampleSize", "Sample Size:", "1000")
          )
        ),
        column(
          2,
          tags$div(
            em("'data' argument"),
            numericInput("columnCount", "Column Count:", "12")
          )
        ),
        column(
          2,
          tags$div(
            em("'rotateTitle' argument"),
            checkboxInput("rotateTitleCB", "Rotate Titles", FALSE)
          )
        ),
        column(
          2,
          tags$div(
            em("'columnLabels' argument"),
            checkboxInput("columnLabelsCB", "Provide labels to use in place of column names", FALSE)
          )
        ),
        column(
          2,
          tags$div(
            em("'inputColumns' argument"),
            selectInput(
              "inputColumnsSelect",
              "Input Columns:",
              choices = list("All" = 1, "Odd" = 2, "Even" = 3),
              selected = "All"
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'categorical' argument"),
            selectInput(
              "categoricalColumnsSelect",
              "Categorical Columns:",
              choices = list("1/3" = 3, "1/4" = 4),
              selected = "1/3"
            )
          )
        ),
      ),
      fluidRow(
        column(
          2,
          tags$div(
            em("'distribType' argument"),
            selectInput(
              "distribType",
              "Distribution Representation:",
              choices = list("Histogram" = 2, "Density Plot" = 1),
              selected = 2
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'regressionType' argument"),
            checkboxInput("linearRegressionCB", "Linear Regression", FALSE)
          )
        ),
        column(
          2,
          tags$div(
            em("'regressionType' argument"),
            checkboxInput("loessCB", "Local Polynomial Regression", FALSE)
          )
        ),
        column(
          2,
          tags$div(
            em("'corrPlotType' argument"),
            selectInput(
              "corrPlotTypeSelect",
              "Correlation Plot Type:",
              choices = list(
                "Empty" = "Empty",
                "Circles" = "Circles",
                "Text" = "Text",
                "AbsText" = "AbsText"
              ),
              selected = "Circles"
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'corrPlotCS' argument"),
            selectInput(
              "corrPlotCsSelect",
              "Correlation Color Scale:",
              choices = list(
                "Viridis" = "Viridis", "Inferno" = "Inferno", "Magma" = "Magma",
                "Plasma" = "Plasma", "Warm" = "Warm", "Cool" = "Cool",
                "Rainbow" = "Rainbow", "CubehelixDefault" = "CubehelixDefault",
                "Blues" = "Blues", "Greens" = "Greens", "Greys" = "Greys",
                "Oranges" = "Oranges", "Purples" = "Purples", "Reds" = "Reds",
                "BuGn" = "BuGn", "BuPu" = "BuPu", "GnBu" = "GnBu", "OrRd" = "OrRd",
                "PuBuGn" = "PuBuGn", "PuBu" = "PuBu", "PuRd" = "PuRd",
                "RdBu" = "RdBu", "RdPu" = "RdPu", "YlGnBu" = "YlGnBu",
                "YlGn" = "YlGn", "YlOrBr" = "YlOrBr", "YlOrRd" = "YlOrRd"
              ),
              selected = "Magma"
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'cssRules/plotProperties' arguments"),
            checkboxInput("customStyleCB", "Use Custom Style", FALSE)
          )
        )
      ),
      fluidRow(
        column(
          2,
          tags$div(
            em("'keptColumns' argument"),
            selectInput(
              "colSelect",
              "Available Columns:",
              choices = list("All" = 1, "Odd" = 2, "Even" = 3),
              selected = "All"
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'zAxisDim' argument"),
            checkboxInput("zAxisUsedCB", "Use Z Axis", FALSE)
          )
        ),
        column(
          2,
          tags$div(
            em("'zAxisDim' argument"),
            selectInput("zAxisSelect", "Z Axis:", character(0))
          )
        ),
        column(
          2,
          tags$div(
            em("'continuousCS' argument"),
            selectInput(
              "continuousCsSelect",
              "Continuous Color Scale:",
              choices = list(
                "Viridis" = "Viridis", "Inferno" = "Inferno", "Magma" = "Magma", "Plasma" = "Plasma",
                "Warm" = "Warm", "Cool" = "Cool", "Rainbow" = "Rainbow", "CubehelixDefault" = "CubehelixDefault",
                "Blues" = "Blues", "Greens" = "Greens", "Greys" = "Greys", "Oranges" = "Oranges",
                "Purples" = "Purples", "Reds" = "Reds", "BuGn" = "BuGn", "BuPu" = "BuPu", "GnBu" = "GnBu",
                "OrRd" = "OrRd", "PuBuGn" = "PuBuGn", "PuBu" = "PuBu", "PuRd" = "PuRd", "RdBu" = "RdBu",
                "RdPu" = "RdPu", "YlGnBu" = "YlGnBu", "YlGn" = "YlGn", "YlOrBr" = "YlOrBr", "YlOrRd" = "YlOrRd"
              ),
              selected = "Viridis"
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'categoricalCS' argument"),
            selectInput(
              "categoricalCsSelect",
              "Categorical Color Scale:",
              choices = list(
                "Category10" = "Category10", "Accent" = "Accent", "Dark2" = "Dark2",
                "Paired" = "Paired", "Set1" = "Set1"
              ),
              selected = "Category10"
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'slidersPosition' argument"),
            checkboxInput("slidersPositionCB", "Use Custom Sliders Position", FALSE)
          )
        )
      )
    )
  ),
  actionButton("buildAction", "Generate Sampling & Build Scatter Plot Matrix"),
  br(),
  br(),
  bsCollapse(
    bsCollapsePanel(
      "Functions",
      style = "primary",
      fluidRow(
        column(
          2,
          tags$div(
            em("'setDistribType'"),
            selectInput(
              "distribType2",
              "Distribution Representation:",
              choices = list("Histogram" = 2, "Density Plot" = 1),
              selected = 2
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'setRegressionType'"),
            checkboxInput("linearRegressionCB2", "Linear Regression", FALSE)
          )
        ),
        column(
          2,
          tags$div(
            em("'setRegressionType'"),
            checkboxInput("loessCB2", "Local Polynomial Regression", FALSE)
          )
        ),
        column(
          2,
          tags$div(
            em("'setCorrPlotType'"),
            selectInput(
              "corrPlotTypeSelect2",
              "Correlation Plot Type:",
              choices = list(
                "Empty" = "Empty",
                "Circles" = "Circles",
                "Text" = "Text",
                "AbsText" = "AbsText"
              ),
              selected = "Circles"
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'setCorrPlotCS'"),
            selectInput(
              "corrPlotCsSelect2",
              "Correlation Color Scale:",
              choices = list(
                "Viridis" = "Viridis", "Inferno" = "Inferno", "Magma" = "Magma", "Plasma" = "Plasma",
                "Warm" = "Warm", "Cool" = "Cool", "Rainbow" = "Rainbow", "CubehelixDefault" = "CubehelixDefault",
                "Blues" = "Blues", "Greens" = "Greens", "Greys" = "Greys", "Oranges" = "Oranges",
                "Purples" = "Purples", "Reds" = "Reds", "BuGn" = "BuGn", "BuPu" = "BuPu", "GnBu" = "GnBu",
                "OrRd" = "OrRd", "PuBuGn" = "PuBuGn", "PuBu" = "PuBu", "PuRd" = "PuRd", "RdBu" = "RdBu",
                "RdPu" = "RdPu", "YlGnBu" = "YlGnBu", "YlGn" = "YlGn", "YlOrBr" = "YlOrBr", "YlOrRd" = "YlOrRd"
              ),
              selected = "Magma"
            )
          )
        )
      ),
      fluidRow(
        column(
          2,
          tags$div(
            em("'setKeptColumns'"),
            selectInput(
              "colSelect2",
              "Available Columns:",
              choices = list("All" = 1, "Odd" = 2, "Even" = 3, "Add First Four" = 4),
              selected = "All"
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'setZAxis'"),
            checkboxInput("zAxisUsedCB2", "Use Z Axis", FALSE)
          )
        ),
        column(
          2,
          tags$div(
            em("'setZAxis'"),
            selectInput("zAxisSelect2", "Z Axis:", character(0))
          )
        ),
        column(
          2,
          tags$div(
            em("'setContinuousColorScale'"),
            selectInput(
              "continuousCsSelect2",
              "Continuous Color Scale:",
              choices = list(
                "Viridis" = "Viridis", "Inferno" = "Inferno", "Magma" = "Magma", "Plasma" = "Plasma",
                "Warm" = "Warm", "Cool" = "Cool", "Rainbow" = "Rainbow", "CubehelixDefault" = "CubehelixDefault",
                "Blues" = "Blues", "Greens" = "Greens", "Greys" = "Greys", "Oranges" = "Oranges",
                "Purples" = "Purples", "Reds" = "Reds", "BuGn" = "BuGn", "BuPu" = "BuPu", "GnBu" = "GnBu",
                "OrRd" = "OrRd", "PuBuGn" = "PuBuGn", "PuBu" = "PuBu", "PuRd" = "PuRd", "RdBu" = "RdBu",
                "RdPu" = "RdPu", "YlGnBu" = "YlGnBu", "YlGn" = "YlGn", "YlOrBr" = "YlOrBr", "YlOrRd" = "YlOrRd"
              ),
              selected = "Viridis"
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'setCategoricalColorScale'"),
            selectInput(
              "categoricalCsSelect2",
              "Categorical Color Scale:",
              choices = list(
                "Category10" = "Category10", "Accent" = "Accent", "Dark2" = "Dark2",
                "Paired" = "Paired", "Set1" = "Set1"
              ),
              selected = "Category10"
            )
          )
        )
      ),
      fluidRow(
        column(
          2,
          tags$div(
            em("'setCutoffs'"),
            actionButton("clearCutoffsAction", "Remove All Cutoffs")
          )
        ),
        column(
          2,
          tags$div(
            em("'changeMouseMode'"),
            selectInput(
              "mouseMode",
              "Mouse Interactions:",
              c("Tooltip" = "tooltip", "Filter" = "filter", "Zoom" = "zoom")
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'getPlotConfig/saveWidget'"),
            actionButton("downloadButton", "Download Widget")
          )
        ),
        column(
          2,
          downloadButton("associatedDownloadButton", "Download Widget", style = "visibility: hidden;")
        )
      )
    )
  ),
  scatterPlotMatrixOutput("scatterPlotMatrix", height = 960)
)

#####################
# Define server logic
#####################

server <- function(input, output, session) { # nolint

  allItem <- function(names) {
    sapply(seq_len(length(names)), function(i) TRUE)
  }
  oddItem <- function(names) {
    sapply(seq_len(length(names)), function(i) (i %% 2) == 1)
  }
  evenItem <- function(names) {
    sapply(seq_len(length(names)), function(i) i %% 2 == 0)
  }
  noneItem <- function(names) {
    sapply(seq_len(length(names)), function(i) FALSE)
  }
  colSelectFnList <- c(allItem, oddItem, evenItem)
  inputColumnsSelectFnList <- c(allItem, oddItem, evenItem)

  # Create Reactive expression which generates fake data based on 'input$buildAction' changes
  fakeData <- eventReactive(input$buildAction, {
    columnNames <- sapply(1:input$columnCount, function(i) paste("Col", i, sep = ""))
    columnLabels <- sapply(1:input$columnCount, function(i) paste("Long-name<br>for<br>column", i, sep = " "))
    categoricalColumnsRatio <- as.numeric(shiny::isolate(input$categoricalColumnsSelect))
    categorical <- sapply(1:input$columnCount, function(i) {
      if (i %% categoricalColumnsRatio == 1) {
        catId <- (i + categoricalColumnsRatio - 1) / categoricalColumnsRatio
        prefix <- paste("Cat", catId, "-", sep = "")
        return(paste(prefix, c(1:(catId * 2)), sep = ""))
      }
      return(NULL)
    })
    mat <- sapply(1:input$columnCount, function(i) {
      if (i %% categoricalColumnsRatio == 1) {
        return(sample(categorical[[i]], size = input$sampleSize, replace = T))
      }
      if (i %% 2 == 0) {
        return(10^ (i %% 24) * rnorm(input$sampleSize, 35, 5))
      }
      return(10^- (i %% 24) * runif(input$sampleSize, -i, i))
    })

    toreturn <- list()
    toreturn$data <- data.frame(mat)
    names(toreturn$data) <- columnNames
    toreturn$categorical <- categorical
    toreturn$columnLabels <- columnLabels
    toreturn
  })

  # If 'columnCount' has been changed ...
  observeEvent(input$columnCount, {
    columnNames <- sapply(1:input$columnCount, function(i) paste("Col", i, sep = ""))
    shiny::updateSelectInput(session, inputId = "zAxisSelect", choices = columnNames, selected = character(0))
  })

  dataForDownload <- NULL
  spmForDownload <- NULL

  # If 'buildAction' has been clicked ...
  output$scatterPlotMatrix <- renderScatterPlotMatrix({
    args <- fakeData()
    dataForDownload <<- args$data
    dimNames <- colnames(args$data)

    inputColumnsIndex <- as.numeric(shiny::isolate(input$inputColumnsSelect))
    inputColumns <- as.logical(inputColumnsSelectFnList[[inputColumnsIndex]](dimNames))

    colFnIndex <- as.numeric(shiny::isolate(input$colSelect))
    keptColumns <- as.logical(colSelectFnList[[colFnIndex]](dimNames))

    linearFlag <- ifelse(shiny::isolate(input$linearRegressionCB), 1, 0)
    loessFlag <- ifelse(shiny::isolate(input$loessCB), 2, 0)

    cssRules <-
      if (shiny::isolate(input$customStyleCB))
        list(
          ".jitterZone" = "fill: white"
        )
      else
        NULL

    plotProperties <-
      if (shiny::isolate(input$customStyleCB))
        list(
          noCatColor = "DarkCyan",
          watermarkColor = "mistyrose",
          point = list(
            alpha = 0.3,
            radius = 4
          ),
          regression = list(
            strokeWidth = 5
          )
        )
      else
        NULL

    slidersPosition <-
      if (shiny::isolate(input$slidersPositionCB))
        list(
          dimCount = 5,
          xStartingDimIndex = 3,
          yStartingDimIndex = 3
        )
      else
        NULL

    scatterPlotMatrix(
      data = args$data,
      categorical = args$categorical,
      inputColumns = inputColumns,
      keptColumns = keptColumns,
      zAxisDim = if (shiny::isolate(input$zAxisUsedCB)) shiny::isolate(input$zAxisSelect) else NULL,
      distribType = as.numeric(shiny::isolate(input$distribType)),
      regressionType = linearFlag + loessFlag,
      corrPlotType = as.character(shiny::isolate(input$corrPlotTypeSelect)),
      corrPlotCS = as.character(shiny::isolate(input$corrPlotCsSelect)),
      rotateTitle = shiny::isolate(input$rotateTitleCB),
      columnLabels = if (shiny::isolate(input$columnLabelsCB)) args$columnLabels else NULL,
      continuousCS = as.character(shiny::isolate(input$continuousCsSelect)),
      categoricalCS = as.character(shiny::isolate(input$categoricalCsSelect)),
      eventInputId = "myPlotEvent",
      controlWidgets = NULL,
      cssRules = cssRules,
      plotProperties = plotProperties,
      slidersPosition = slidersPosition
    )
  })

  axisInit <- FALSE

  observe({
    axisInit <<- TRUE
    choices <- colnames(fakeData()$data)
    shiny::updateSelectInput(session, inputId = "zAxisSelect2", choices = choices, selected = character(0))
    axisInit <<- FALSE
  })

  # If 'myPlotEvent' has been changed ...
  observeEvent(input$myPlotEvent, {
    if (axisInit == FALSE && !is.null(input$myPlotEvent) && input$myPlotEvent$type == "zAxisChange") {
      zDim <- input$myPlotEvent$value
      choices <- shiny::isolate(colnames(fakeData()$data))
      shiny::updateCheckboxInput(session, "zAxisUsedCB2", value = !is.null(zDim))
      if (!is.null(zDim)) {
        shiny::updateSelectInput(session, inputId = "zAxisSelect2", choices = choices, selected = zDim)
      }
    }
  })

  # If 'distribType2' has been changed ...
  observeEvent(input$distribType2, {
    scatterPlotMatrix::setDistribType("scatterPlotMatrix", input$distribType2)
  })

  # If 'linearRegressionCB2' or 'loessCB2' have been changed ...
  observe({
    linearFlag <- ifelse(input$linearRegressionCB2, 1, 0)
    loessFlag <- ifelse(input$loessCB2, 2, 0)
    scatterPlotMatrix::setRegressionType("scatterPlotMatrix", linearFlag + loessFlag)
  })

  # If 'corrPlotTypeSelect2' has been changed ...
  observeEvent(input$corrPlotTypeSelect2, {
    scatterPlotMatrix::setCorrPlotType("scatterPlotMatrix", input$corrPlotTypeSelect2)
  })

  # If 'corrPlotCsSelect2' has been changed ...
  observeEvent(input$corrPlotCsSelect2, {
    scatterPlotMatrix::setCorrPlotCS("scatterPlotMatrix", input$corrPlotCsSelect2)
  })

  # If 'continuousCsSelect2' has been changed ...
  observeEvent(input$continuousCsSelect2, {
    scatterPlotMatrix::setContinuousColorScale("scatterPlotMatrix", input$continuousCsSelect2)
  })

  # If 'categoricalCsSelect2' has been changed ...
  observeEvent(input$categoricalCsSelect2, {
    scatterPlotMatrix::setCategoricalColorScale("scatterPlotMatrix", input$categoricalCsSelect2)
  })

  observe({
    scatterPlotMatrix::changeMouseMode("scatterPlotMatrix", input$mouseMode)
  })

  # If 'colSelect2' has been changed ...
  observeEvent(input$colSelect2, {
    args <- fakeData()
    dimNames <- colnames(args$data)
    colFnIndex <- as.numeric(shiny::isolate(input$colSelect2))
    if (colFnIndex == 4) {
      keptColumns <- list()
      for (i in 1:4) {
        keptColumns[dimNames[i]] <- list(TRUE)
      }
      scatterPlotMatrix::setKeptColumns("scatterPlotMatrix", keptColumns)
    }
    else {
      keptColumns <- as.logical(colSelectFnList[[colFnIndex]](dimNames))
      scatterPlotMatrix::setKeptColumns("scatterPlotMatrix", keptColumns)
    }
  })

  # If 'clearCutoffsAction' has been clicked ...
  observeEvent(input$clearCutoffsAction, {
    scatterPlotMatrix::setCutoffs("scatterPlotMatrix", NULL)
  })

  # If 'downloadButton' has been clicked, send a 'getPlotConfig' message
  observeEvent(input$downloadButton, {
      scatterPlotMatrix::getPlotConfig("scatterPlotMatrix", "ConfigForDownload")
  })

  # When the 'ConfigForDownload' reactive input is changed,
  # create a scatterPlotMatrix and save it by emulating a click on 'associatedDownloadButton'.
  observeEvent(input$ConfigForDownload, {
    spmForDownload <<- scatterPlotMatrix(
      data = dataForDownload,
      categorical = input$ConfigForDownload$categorical,
      inputColumns = input$ConfigForDownload$inputColumns,
      cutoffs = input$ConfigForDownload$cutoffs,
      keptColumns = input$ConfigForDownload$keptColumns,
      zAxisDim = input$ConfigForDownload$zAxisDim,
      distribType = as.numeric(input$ConfigForDownload$distribType),
      regressionType = as.numeric(input$ConfigForDownload$regressionType),
      corrPlotType = input$ConfigForDownload$corrPlotType,
      corrPlotCS = input$ConfigForDownload$corrPlotCS,
      rotateTitle = input$ConfigForDownload$rotateTitle,
      columnLabels = input$ConfigForDownload$columnLabels,
      continuousCS = input$ConfigForDownload$continuousCS,
      categoricalCS = input$ConfigForDownload$categoricalCS,
      controlWidgets = NULL,
      cssRules = input$ConfigForDownload$cssRules,
      plotProperties = input$ConfigForDownload$plotProperties,
      slidersPosition = input$ConfigForDownload$slidersPosition
    )
    shinyjs::runjs("document.getElementById('associatedDownloadButton').click();")
  })

  # if a click on 'associatedDownloadButton' occured, save 'spmForDownload' widget (previously created)
  output$associatedDownloadButton <- downloadHandler(
    filename = function() {
      paste("scatterPlotMatrix-", Sys.Date(), ".html", sep = "")
    },
    content = function(tmpContentFile) {
      htmlwidgets::saveWidget(spmForDownload, tmpContentFile)
    }
  )

  observeEvent(input$zAxisSelect2, {
    if (axisInit == FALSE) {
      scatterPlotMatrix::setZAxis("scatterPlotMatrix", if (input$zAxisUsedCB2) input$zAxisSelect2 else NULL)
    }
  })

  observeEvent(input$zAxisUsedCB2, {
    scatterPlotMatrix::setZAxis("scatterPlotMatrix", if (input$zAxisUsedCB2) input$zAxisSelect2 else NULL)
  })

}

##########################
# Create Shiny app objects
##########################
shinyApp(ui, server)
