package com.masterblastermedia.resolveops.shared;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class CsvTest {
  @ParameterizedTest
  @ValueSource(strings = {"=SUM(A1)", "+cmd", "@formula", "-1+2", "  =1", "\tcommand", "\rcommand"})
  void neutralizesSpreadsheetFormulas(String input) {
    assertTrue(Csv.cell(input).startsWith("\"'"));
  }

  @Test
  void quotesEmbeddedDelimiters() {
    assertEquals("\"A, \"\"quoted\"\" value\"", Csv.cell("A, \"quoted\" value"));
  }

  @Test
  void representsNullAsEmpty() {
    assertEquals("\"\"", Csv.cell(null));
  }
}
