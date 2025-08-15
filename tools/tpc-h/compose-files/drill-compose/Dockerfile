FROM apache/drill:latest

ENV DRILL_LOG_LEVEL=info

COPY drill-override.conf $DRILL_HOME/conf/drill-override.conf
COPY logback.xml $DRILL_HOME/conf/logback.xml

ENTRYPOINT $DRILL_HOME/bin/drillbit.sh run