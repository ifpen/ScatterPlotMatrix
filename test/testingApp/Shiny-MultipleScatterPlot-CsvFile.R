library(shiny)
# unload 'multipleScatterPlot' (only useful for development)
# detach("package:multipleScatterPlot", unload=TRUE)
library(multipleScatterPlot)

###############################
#  Define client user interface
###############################

ui <- fluidPage(
  # Populate with some widgets
  titlePanel("MultiScatterPlot"),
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
  multipleScatterPlotOutput("multipleScatterPlot", height = 800)
)

#####################
# Define server logic
#####################

server <- function(input, output, session) {
  
  fakeData <- eventReactive(input$csvFile, {
      read.csv2(input$csvFile$datapath, header = TRUE, sep=";")
  })

  # If 'csvFile' has been chosen ...
  output$multipleScatterPlot <- renderMultipleScatterPlot({
    multipleScatterPlot(fakeData(), controlWidgets = TRUE)
  })

  observe({
    multipleScatterPlot::changeMouseMode("multipleScatterPlot", input$mouseMode)
  })
  
}

##########################
# Create Shiny app objects
##########################
shinyApp(ui, server)
