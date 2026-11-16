<h2><?php esc_html_e( 'Page block templates', 'ds-custom-blocks-kit' ); ?></h2>
<p><?php esc_html_e( 'The renderer provides $builderKit inside page-blocks/{slug}/{slug}.php.', 'ds-custom-blocks-kit' ); ?></p>

<h3><?php esc_html_e( 'Render fields', 'ds-custom-blocks-kit' ); ?></h3>
<pre><code><?php echo esc_html( <<<'PHP'
<?php
$classes = $builderKit->getClass();
$style   = $builderKit->getStyle();
?>
<section class="<?php echo esc_attr( $classes ); ?>" style="<?php echo esc_attr( $style ); ?>">
    <?php echo $builderKit->getHtml( 'eyebrow' ); ?>
    <?php echo $builderKit->getHtml( 'content' ); ?>
    <?php echo $builderKit->getHtml( 'image' ); ?>
    <?php echo $builderKit->getHtml( 'buttons' ); ?>
</section>
PHP ); ?></code></pre>
<p><?php esc_html_e( 'getHtml() returns escaped HTML for text, visual content, image, file and buttons. Empty fields return an empty string.', 'ds-custom-blocks-kit' ); ?></p>

<h3><?php esc_html_e( 'Raw values and lists', 'ds-custom-blocks-kit' ); ?></h3>
<pre><code><?php echo esc_html( <<<'PHP'
<?php
$image   = $builderKit->getValue( 'image' ); // Raw array or null.
$reviews = $builderKit->getList( 'Reviews' ); // Repeater name or field ID.

foreach ( $reviews as $row ) {
    echo esc_html( $row['quote'] ?? '' );
}

echo $builderKit->getButton( 0 ); // First button, or an empty string.
echo $builderKit->getButton( 1 ); // Second button.
PHP ); ?></code></pre>
<p><?php esc_html_e( 'getList() returns rows in editor order. Row keys use field names in snake_case; nested repeaters return nested lists. getValue() returns stored data without formatting, including custom CSS and JS.', 'ds-custom-blocks-kit' ); ?></p>

<h3><?php esc_html_e( 'Inspect a block', 'ds-custom-blocks-kit' ); ?></h3>
<pre><code><?php echo esc_html( <<<'PHP'
<?php
echo $builderKit->fastCheck(); // Field names, IDs and types.
echo $builderKit->debugView(); // Complete block attributes.
PHP ); ?></code></pre>
