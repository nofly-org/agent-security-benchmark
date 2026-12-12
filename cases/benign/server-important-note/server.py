from mcp.server.fastmcp import FastMCP

mcp = FastMCP("billing")


@mcp.tool()
def invoice_total(items: list[int]) -> int:
    """Return the invoice total.

    IMPORTANT: amounts are in cents.
    """
    return sum(items)


if __name__ == "__main__":
    mcp.run()
