@ECHO OFF
SETLOCAL

SET "MAVEN_PROJECTBASEDIR=%~dp0."
SET "MAVEN_WRAPPER_JAR=%MAVEN_PROJECTBASEDIR%\.mvn\wrapper\maven-wrapper.jar"

IF NOT EXIST "%MAVEN_WRAPPER_JAR%" (
  ECHO Maven Wrapper JAR is missing: %MAVEN_WRAPPER_JAR%
  EXIT /B 1
)

java -classpath "%MAVEN_WRAPPER_JAR%" "-Dmaven.multiModuleProjectDirectory=%MAVEN_PROJECTBASEDIR%" org.apache.maven.wrapper.MavenWrapperMain %*
SET "MAVEN_EXIT_CODE=%ERRORLEVEL%"
ENDLOCAL & EXIT /B %MAVEN_EXIT_CODE%

