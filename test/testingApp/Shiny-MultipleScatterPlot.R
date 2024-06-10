library(shiny)
library(shinyjs)
library(shinyBS)
# To unload 'multipleScatterPlot' (only useful for development),
# use: `detach("package:multipleScatterPlot", unload=TRUE)`
library(multipleScatterPlot)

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
  titlePanel("MultiScatterPlot - TestingApp"),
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
        )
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
            em("'continuousCS' argument"),
            selectInput(
              "continuousCsSelect",
              "Continuous Color Scale:",
              choices = list(
                "Viridis" = "Viridis", "Inferno" = "Inferno", "Magma" = "Magma", "Plasma" = "Plasma",
                "Warm" = "Warm", "Cool" = "Cool", "Rainbow" = "Rainbow",
                "CubehelixDefault" = "CubehelixDefault", "Blues" = "Blues", "Greens" = "Greens",
                "Greys" = "Greys", "Oranges" = "Oranges", "Purples" = "Purples", "Reds" = "Reds",
                "BuGn" = "BuGn", "BuPu" = "BuPu", "GnBu" = "GnBu", "OrRd" = "OrRd",
                "PuBuGn" = "PuBuGn", "PuBu" = "PuBu", "PuRd" = "PuRd", "RdBu" = "RdBu",
                "RdPu" = "RdPu", "YlGnBu" = "YlGnBu", "YlGn" = "YlGn", "YlOrBr" = "YlOrBr",
                "YlOrRd" = "YlOrRd"
              ),
              selected = "Viridis")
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
                "Category10" = "Category10", "Accent" = "Accent",
                "Dark2" = "Dark2", "Paired" = "Paired", "Set1" = "Set1"
              ),
              selected = "Category10")
          )
        ),
        column(
          2,
          tags$div(
            em("'legendVisibility' argument"),
            checkboxInput("legendVisibilityCB", "Display Legend", TRUE)
          )
        )
      ),
      fluidRow(
        column(
          2,
          tags$div(
            em("'mouseMode' argument"),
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
            em("'visiblePlots' argument"),
            selectInput(
              "visiblePlotsSelect",
              "Plots to display:",
              choices = list("All" = 1, "Odd" = 2, "Even" = 3),
              selected = "All"
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'xAxisDim' argument"),
            selectInput("xAxisSelect", "X Axis:",
              choices = list(
                "All the same" = 1,
                "One by one" = 2,
                "Two by two" = 3,
                "Three by three" = 4
              ),
              selected = 2
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'yAxisDim' argument"),
            selectInput("yAxisSelect", "Y Axis:",
              choices = list(
                "All the same" = 1,
                "One by one" = 2,
                "Two by two" = 3,
                "Three by three" = 4
              ),
              selected = 3
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'zAxisDim' argument"),
            selectInput("zAxisSelect", "Z Axis:",
              choices = list(
                "All the same" = 1,
                "One by one" = 2,
                "Two by two" = 3,
                "Three by three" = 4,
                "Not used" = 5
              ),
              selected = 4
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
      )
    )
  ),
  actionButton("buildAction", "Generate Sampling & Build Multiple Scatter Plot"),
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
            em("'setContinuousColorScale'"),
            selectInput(
              "continuousCsSelect2",
              "Continuous Color Scale:",
              choices = list(
                "Viridis" = "Viridis", "Inferno" = "Inferno", "Magma" = "Magma", "Plasma" = "Plasma", "Warm" = "Warm",
                "Cool" = "Cool", "Rainbow" = "Rainbow", "CubehelixDefault" = "CubehelixDefault", "Blues" = "Blues",
                "Greens" = "Greens", "Greys" = "Greys", "Oranges" = "Oranges", "Purples" = "Purples", "Reds" = "Reds",
                "BuGn" = "BuGn", "BuPu" = "BuPu", "GnBu" = "GnBu", "OrRd" = "OrRd", "PuBuGn" = "PuBuGn", "PuBu" = "PuBu",
                "PuRd" = "PuRd", "RdBu" = "RdBu", "RdPu" = "RdPu", "YlGnBu" = "YlGnBu", "YlGn" = "YlGn",
                "YlOrBr" = "YlOrBr", "YlOrRd" = "YlOrRd"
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
              selected = "Category10")
          )
        ),
        column(
          2,
          tags$div(
            em("'changeLegendVisibility'"),
            checkboxInput("legendVisibilityCB2", "Display Legend", TRUE)
          )
        )
      ),
      fluidRow(
        column(
          2,
          tags$div(
            tags$label(class = "control-label", "Toggle plots to display:"),
            tags$div(id = "visibilityPad")
          )
        ),
        column(
          2,
          tags$div(
            tags$label(class = "control-label", "Select plots to customize:"),
            tags$div(id = "selectionPad")
          )
        ),
        column(
          2,
          tags$div(
            em("'setXAxis'"),
            selectInput("xAxisSelect2", "X Axis:", character(0))
          )
        ),
        column(
          2,
          tags$div(
            em("'setYAxis'"),
            selectInput("yAxisSelect2", "Y Axis:", character(0))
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
            em("'setZAxis'"),
            checkboxInput("zAxisUsedCB2", "Use Z Axis", FALSE)
          )
        )
      ),
      fluidRow(
        column(
          2,
          tags$div(
            em("'changeMouseMode'"),
            selectInput(
              "mouseMode2",
              "Mouse Interactions:",
              c("Tooltip" = "tooltip", "Filter" = "filter", "Zoom" = "zoom")
            )
          )
        ),
        column(
          2,
          tags$div(
            em("'highlightPoint'"),
            actionButton("highlightPointAction", "Highlight Last Point")
          )
        ),
        column(
          2,
          tags$div(
            em("'highlightPoint'"),
            actionButton("clearHlPointAction", "Remove Highlighting")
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
  multipleScatterPlotOutput("multipleScatterPlot", height = 800)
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
  visiblePlotsSelectFnList <- c(allItem, oddItem, evenItem)

  allTheSame <- function(names) {
    names[1]
  }
  oneByOne <- function(names) {
    sapply(c(2, 3, 4, 5, 6, 7, 8, 9, 10), function(i) names[((i - 1) %% length(names)) + 1])
  }
  twoByTwo <- function(names) {
    sapply(c(3, 3, 4, 4, 5, 5, 6, 6, 7), function(i) names[((i - 1) %% length(names)) + 1])
  }
  threeByThree <- function(names) {
    sapply(c(4, 4, 4, 5, 5, 5, 6, 6, 6), function(i) names[((i - 1) %% length(names)) + 1])
  }
  notUsed <- function(names) {
    NULL
  }
  xySelectFnList <- c(allTheSame, oneByOne, twoByTwo, threeByThree)
  zSelectFnList <- c(allTheSame, oneByOne, twoByTwo, threeByThree, notUsed)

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

  dataForDownload <- NULL

  # If 'buildAction' has been clicked ...
  output$multipleScatterPlot <- renderMultipleScatterPlot({
    args <- fakeData()
    dataForDownload <<- args$data
    dimNames <- colnames(args$data)

    inputColumnsIndex <- as.numeric(shiny::isolate(input$inputColumnsSelect))
    inputColumns <- as.logical(inputColumnsSelectFnList[[inputColumnsIndex]](dimNames))

    colFnIndex <- as.numeric(shiny::isolate(input$colSelect))
    keptColumns <- as.logical(colSelectFnList[[colFnIndex]](dimNames))

    visiblePlotsIndex <- as.numeric(shiny::isolate(input$visiblePlotsSelect))
    visiblePlots <- as.logical(visiblePlotsSelectFnList[[visiblePlotsIndex]](1:9))

    linearFlag <- ifelse(shiny::isolate(input$linearRegressionCB), 1, 0)
    loessFlag <- ifelse(shiny::isolate(input$loessCB), 2, 0)

    xAxisFnIndex <- as.numeric(shiny::isolate(input$xAxisSelect))
    yAxisFnIndex <- as.numeric(shiny::isolate(input$yAxisSelect))
    zAxisFnIndex <- as.numeric(shiny::isolate(input$zAxisSelect))

    cssRules <-
      if (shiny::isolate(input$customStyleCB))
        list(
          ".jitterZone" = "fill: pink"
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

    multipleScatterPlot(
      data = args$data,
      categorical = args$categorical,
      inputColumns = inputColumns,
      keptColumns = keptColumns,
      xAxisDim = xySelectFnList[[xAxisFnIndex]](dimNames),
      yAxisDim = xySelectFnList[[yAxisFnIndex]](dimNames),
      zAxisDim = zSelectFnList[[zAxisFnIndex]](dimNames),
      distribType = as.numeric(shiny::isolate(input$distribType)),
      regressionType = linearFlag + loessFlag,
      visiblePlots = visiblePlots,
      columnLabels = if (shiny::isolate(input$columnLabelsCB)) args$columnLabels else NULL,
      continuousCS = as.character(shiny::isolate(input$continuousCsSelect)),
      categoricalCS = as.character(shiny::isolate(input$categoricalCsSelect)),
      mouseMode = as.character(shiny::isolate(input$mouseMode)),
      legendVisibility = shiny::isolate(input$legendVisibilityCB),
      visibilityPadId = "visibilityPad",
      selectionPadId = "selectionPad",
      eventInputId = "myPlotEvent",
      controlWidgets = NULL,
      cssRules = cssRules,
      plotProperties = plotProperties
    )
  })

  axisInit <- FALSE

  observe({
    axisInit <<- TRUE
    choices <- colnames(fakeData()$data)
    shiny::updateSelectInput(session, inputId = "xAxisSelect2", choices = choices, selected = character(0))
    shiny::updateSelectInput(session, inputId = "yAxisSelect2", choices = choices, selected = character(0))
    shiny::updateSelectInput(session, inputId = "zAxisSelect2", choices = choices, selected = character(0))
    axisInit <<- FALSE
  })

  # If 'myPlotEvent' has been changed ...
  observeEvent(input$myPlotEvent, {
    if (axisInit == FALSE && !is.null(input$myPlotEvent) && input$myPlotEvent$type == "selectionChange") {
      eventValue <- input$myPlotEvent$value
      if (length(eventValue) != 0) {
        selection <- eventValue[[1]]
        choices <- shiny::isolate(colnames(fakeData()$data))
        shiny::updateSelectInput(session, inputId = "xAxisSelect2", choices = choices, selected = selection$xDim)
        shiny::updateSelectInput(session, inputId = "yAxisSelect2", choices = choices, selected = selection$yDim)
        shiny::updateCheckboxInput(session, "zAxisUsedCB2", value = !is.null(selection$zDim))
        if (!is.null(selection$zDim)) {
          shiny::updateSelectInput(session, inputId = "zAxisSelect2", choices = choices, selected = selection$zDim)
        }
      }
    }
    if (!is.null(input$myPlotEvent) && input$myPlotEvent$type == "pointClicked") {
      shiny::showNotification("a point has been clicked")
    }
  })

  # If 'distribType2' has been changed ...
  observeEvent(input$distribType2, {
    multipleScatterPlot::setDistribType("multipleScatterPlot", input$distribType2)
  })

  # If 'linearRegressionCB2' or 'loessCB2' have been changed ...
  observe({
    linearFlag <- ifelse(input$linearRegressionCB2, 1, 0)
    loessFlag <- ifelse(input$loessCB2, 2, 0)
    multipleScatterPlot::setRegressionType("multipleScatterPlot", linearFlag + loessFlag)
  })

  # If 'continuousCsSelect2' has been changed ...
  observeEvent(input$continuousCsSelect2, {
    multipleScatterPlot::setContinuousColorScale("multipleScatterPlot", input$continuousCsSelect2)
  })

  # If 'categoricalCsSelect2' has been changed ...
  observeEvent(input$categoricalCsSelect2, {
    multipleScatterPlot::setCategoricalColorScale("multipleScatterPlot", input$categoricalCsSelect2)
  })

  # If 'highlightPointAction' has been clicked ...
  observeEvent(input$highlightPointAction, {
    lastRowIndex <- nrow(fakeData()$data)
    multipleScatterPlot::highlightPoint("multipleScatterPlot", lastRowIndex)
  })
  
  # If 'clearHlPointAction' has been clicked ...
  observeEvent(input$clearHlPointAction, {
    multipleScatterPlot::highlightPoint("multipleScatterPlot", NULL)
  })
  
  observe({
    multipleScatterPlot::changeMouseMode("multipleScatterPlot", input$mouseMode2)
  })

  observe({
    multipleScatterPlot::changeLegendVisibility("multipleScatterPlot", input$legendVisibilityCB2)
  })

  # If 'downloadButton' has been clicked, send a 'getPlotConfig' message
  observeEvent(input$downloadButton, {
    multipleScatterPlot::getPlotConfig("multipleScatterPlot", "ConfigForDownload")
  })

  mspForDownload <- NULL

  # When the 'ConfigForDownload' reactive input is changed,
  # create a multipleScatterPlot and save it by emulating a click on 'associatedDownloadButton'.
  observeEvent(input$ConfigForDownload, {
    mspForDownload <<- multipleScatterPlot(
      data = dataForDownload,
      categorical = input$ConfigForDownload$categorical,
      inputColumns = input$ConfigForDownload$inputColumns,
      cutoffs = input$ConfigForDownload$cutoffs,
      keptColumns = input$ConfigForDownload$keptColumns,
      xAxisDim = input$ConfigForDownload$xAxisDim,
      yAxisDim = input$ConfigForDownload$yAxisDim,
      zAxisDim = input$ConfigForDownload$zAxisDim,
      visiblePlots = input$ConfigForDownload$visiblePlots,
      distribType = as.numeric(input$ConfigForDownload$distribType),
      regressionType = as.numeric(input$ConfigForDownload$regressionType),
      columnLabels = input$ConfigForDownload$columnLabels,
      continuousCS = input$ConfigForDownload$continuousCS,
      categoricalCS = input$ConfigForDownload$categoricalCS,
      mouseMode = input$ConfigForDownload$mouseMode,
      legendVisibility = input$ConfigForDownload$legendVisibility,
      controlWidgets = NULL,
      cssRules = input$ConfigForDownload$cssRules,
      plotProperties = input$ConfigForDownload$plotProperties
    )
    shinyjs::runjs("document.getElementById('associatedDownloadButton').click();")
  })

  # if a click on 'associatedDownloadButton' occurred, save 'spmForDownload' widget (previously created)
  output$associatedDownloadButton <- downloadHandler(
    filename = function() {
      paste("multipleScatterPlot-", Sys.Date(), ".html", sep = "")
    },
    content = function(tmpContentFile) {
      htmlwidgets::saveWidget(mspForDownload, tmpContentFile)
    }
  )

  observeEvent(input$xAxisSelect2, {
    if (axisInit == FALSE) {
      multipleScatterPlot::setXAxis("multipleScatterPlot", input$xAxisSelect2)
    }
  })

  observeEvent(input$yAxisSelect2, {
    if (axisInit == FALSE) {
      multipleScatterPlot::setYAxis("multipleScatterPlot", input$yAxisSelect2)
    }
  })

  observeEvent(input$zAxisSelect2, {
    if (axisInit == FALSE) {
      multipleScatterPlot::setZAxis("multipleScatterPlot", if (input$zAxisUsedCB2) input$zAxisSelect2 else NULL)
    }
  })

  observeEvent(input$zAxisUsedCB2, {
    multipleScatterPlot::setZAxis("multipleScatterPlot", if (input$zAxisUsedCB2) input$zAxisSelect2 else NULL)
  })

}

##########################
# Create Shiny app objects
##########################
shinyApp(ui, server)
