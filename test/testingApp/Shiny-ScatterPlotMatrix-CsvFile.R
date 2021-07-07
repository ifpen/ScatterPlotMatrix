library(shiny)
# unload 'scatterPlotMatrix' (only useful for development)
# detach("package:scatterPlotMatrix", unload=TRUE)
library(scatterPlotMatrix)

###############################
#  Define client user interface
###############################

ui <- fluidPage(
  # Populate with some widgets
  titlePanel("Fake NextStep"),
  wellPanel(
    fluidRow(
      column(
        3,
        fileInput("csvFile", "Choose CSV File", accept = c(
          "text/csv",
          "text/comma-separated-values,text/plain",
          ".csv")
        )
      ),
      column(
        3,
        selectInput("mouseMode", "Mouse Interactions:", c("Tooltip" = "tooltip", "Filter" = "filter", "Zoom" = "zoom"))
      )
    )
  ),
  scatterPlotMatrixOutput("scatterPlotMatrix", height = 960)
)

#####################
# Define server logic
#####################

server <- function(input, output, session) {
  
  fakeData <- eventReactive(input$csvFile, {
      read.csv2(input$csvFile$datapath, header = TRUE, sep=";")
  })

  # If 'csvFile' has been chosen ...
  output$scatterPlotMatrix <- renderScatterPlotMatrix({
    scatterPlotMatrix(fakeData(), controlWidgets = TRUE)
  })

  observe({
    scatterPlotMatrix::changeMouseMode("scatterPlotMatrix", input$mouseMode)
  })
  
}

##########################
# Create Shiny app objects
##########################
shinyApp(ui, server)
