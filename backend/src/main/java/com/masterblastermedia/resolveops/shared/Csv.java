package com.masterblastermedia.resolveops.shared;

import java.util.List;

public final class Csv {
  private Csv() {}

  public static String cell(Object value) {
    String text = value == null ? "" : value.toString();
    if (text.matches("(?s)^[\\s]*[=+@-].*") || text.startsWith("\t") || text.startsWith("\r"))
      text = "'" + text;
    return "\"" + text.replace("\"", "\"\"") + "\"";
  }

  public static String row(List<?> values) {
    return values.stream().map(Csv::cell).collect(java.util.stream.Collectors.joining(","))
        + "\r\n";
  }
}
